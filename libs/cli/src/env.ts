import type { Arguments } from './types/Arguments'
import type { Command } from './Command'
import type { EnvPlugin } from './types/EnvPlugin'
import type { Help } from './Help'
import type { ICommand } from './types/ICommand'
import type { Mount } from './types/Mount'
import type { Option } from './types/Option'
import type { Options } from './types/Options'
import type { Plugins } from './types/Plugins'
import type { SubCommands } from './types/SubCommands'
import { applyOverrides } from './internal/options/applyOverrides'
import { commandsWithin } from './internal/commands/commandsWithin'
import { findDeclaringCommand } from './findDeclaringCommand'
import { getCommandOptions } from './getCommandOptions'
import { isConfigurable } from './isConfigurable'
import { getOwnProperty } from '@bemoje/object/getOwnProperty'
import { isConfigurableOn } from './isConfigurableOn'
import { namesFromRoot } from './internal/commands/namesFromRoot'
import { valueOfText } from './internal/values/valueOfText'

// of a command that takes the environment: the name is free
type PluginsBefore = Plugins & { env?: never }

/**
 * The plugin of the root of a CLI whose options each have an environment variable, which is their value when they are
 * not typed. It is named by the prefix, the names of the commands to the one that declared the option, and the long
 * name of the option. An option that has an action or is hidden from the config, there or on the command, has none.
 * An option may have one of each command that has it in place of that, named by that command.
 *
 * Two options with one variable are an error, thrown when the commands are first read or help is first rendered. It is
 * looked for when every command has added what it adds by then, whatever the order they and the plugins were declared
 * in: also an option that a subcommand adds only then counts.
 */
export function env({
  prefix,
}: {
  prefix: string
}): <A extends Arguments, O extends Options, S extends SubCommands, P extends PluginsBefore>(
  cli: Command<A, O, S, P>,
  mount: Mount<A, O, S, P>
) => Command<A, O, S, P & { env: EnvPlugin }> {
  const variableOf: EnvPlugin['variableOf'] = (option, cmd) => {
    const naming = namingCommandOf(option, cmd)
    const words = naming && [prefix, ...namesFromRoot(naming).slice(1), option.long]
    return words?.join('_').replaceAll('-', '_').toUpperCase()
  }
  return <A extends Arguments, O extends Options, S extends SubCommands, P extends PluginsBefore>(
    cli: Command<A, O, S, P>,
    mount: Mount<A, O, S, P>
  ) => {
    return mount('env', { variableOf })
      .addValueSource({
        name: 'environment',
        hidesValue: true,
        valueOf: (option, cmd) => {
          const variable = variableOf(option, cmd)
          // own only: the environment has the properties of every object too
          const text = variable === undefined ? undefined : getOwnProperty(process.env, variable)
          return text === undefined ? undefined : valueOfText(option, text)
        },
      })
      .beforeRead(() => {
        // only now: after the plugins that hide an option as the commands are
        // complete, also one that is used later
        cli.whenComplete(() => {
          assertOneOptionEach(cli, variableOf)
        })
      })
      .extendHelp((help) => {
        endWithTheRule(help, variableOf)
      })
  }
}

// the command whose names the variable of the option on the command is made of
function namingCommandOf(option: Option, cmd: ICommand): ICommand | undefined {
  const declaring = findDeclaringCommand(option, cmd)
  if (!declaring || !option.variablePerCommand) {
    return isConfigurableOn(option, cmd) ? declaring : undefined
  }
  return isConfigurable(applyOverrides(option, cmd)) ? cmd : undefined
}

function assertOneOptionEach(cli: ICommand, variableOf: EnvPlugin['variableOf']): void {
  const taken = new Map<string, string>()
  for (const cmd of commandsWithin(cli)) {
    for (const option of optionsNamedBy(cmd)) {
      const variable = variableOf(option, cmd)
      if (variable === undefined) {
        continue
      }
      const named = `${namesFromRoot(cmd).join(' ')} --${option.long}`
      const other = taken.get(variable)
      if (other) {
        throw new Error(`The variable ${variable} is of two options: ${other} and ${named}.`)
      }
      taken.set(variable, named)
    }
  }
}

// its own, and those it inherits that have a variable of each command
function optionsNamedBy(cmd: ICommand): Option[] {
  return getCommandOptions(cmd).filter((option) => {
    return option.variablePerCommand || findDeclaringCommand(option, cmd) === cmd
  })
}

// one line for all, as each option with its variable would make the help long
function endWithTheRule(help: Help, variableOf: EnvPlugin['variableOf']): void {
  const render = help.render.bind(help)
  help.render = () => {
    const example = exampleOption(help, variableOf)
    if (!example) {
      return render()
    }
    const variable = variableOf(example, help.takingCommand())
    const line = `An option has an environment variable too: --${example.long} is ${variable}.`
    return `${render()}\n${help.fitToWidth(line, help.helpWidth)}\n`
  }
}

// the first listed that the command declares, else the first that it inherits
function exampleOption(help: Help, variableOf: EnvPlugin['variableOf']): Option | undefined {
  const cmd = help.takingCommand()
  const listed = help.visibleOptions().filter((option) => {
    return variableOf(option, cmd) !== undefined
  })
  const declared = listed.find(({ long }) => {
    return cmd.options.some((own) => {
      return own.long === long
    })
  })
  return declared ?? listed[0]
}
