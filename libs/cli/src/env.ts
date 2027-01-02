import type { Arguments } from './types/Arguments'
import type { Command } from './Command'
import type { EnvApi } from './types/EnvApi'
import type { Help } from './Help'
import type { ICommand } from './types/ICommand'
import type { Option } from './types/Option'
import type { Options } from './types/Options'
import type { PluginBuilder } from './types/PluginBuilder'
import type { PluginApis } from './types/PluginApis'
import type { SubCommands } from './types/SubCommands'
import { commandsWithin } from './internal/commands/commandsWithin'
import { findDeclaringCommand } from './findDeclaringCommand'
import { getOwnProperty } from '@bemoje/object/getOwnProperty'
import { isConfigurableOn } from './isConfigurableOn'
import { namesFromRoot } from './internal/commands/namesFromRoot'
import { valueOfText } from './internal/values/valueOfText'

// of a command that takes the environment: the name is free
type PluginApisBefore = PluginApis & { env?: never }

/**
 * The plugin of the root of a CLI whose options each have an environment variable, which is their value when they are
 * not typed. It is named by the prefix, the names of the commands to the one that declared the option, and the long
 * name of the option. An option that has an action or is hidden from the config, there or on the command, has none.
 *
 * Two options with one variable are an error, thrown before the first command line is parsed or the first help is
 * rendered. An option that a plugin adds late counts too, whatever the order the plugins are used in.
 */
export function env({
  prefix,
}: {
  prefix: string
}): <A extends Arguments, O extends Options, S extends SubCommands, P extends PluginApisBefore>(
  cli: Command<A, O, S, P>,
  pluginBuilder: PluginBuilder<A, O, S, P>
) => Command<A, O, S, P & { env: EnvApi }> {
  const variableOf: EnvApi['variableOf'] = (option, cmd) => {
    const declaring = isConfigurableOn(option, cmd) ? findDeclaringCommand(option, cmd) : undefined
    const names = declaring && [prefix, ...namesFromRoot(declaring).slice(1), option.long]
    return names?.join('_').replaceAll('-', '_').toUpperCase()
  }
  return <A extends Arguments, O extends Options, S extends SubCommands, P extends PluginApisBefore>(
    cli: Command<A, O, S, P>,
    pluginBuilder: PluginBuilder<A, O, S, P>
  ) => {
    const withEnv = pluginBuilder.mount('env', { variableOf })
    pluginBuilder
      .addValueSource({
        name: 'environment',
        hidesValue: true,
        valueFor: (option, cmd) => {
          const variable = variableOf(option, cmd)
          // own only: the environment has the properties of every object too
          const text = variable === undefined ? undefined : getOwnProperty(process.env, variable)
          return text === undefined ? undefined : valueOfText(option, text)
        },
      })
      .onReady(() => {
        assertOneOptionEach(cli, variableOf)
      })
    return withEnv.extendHelp((help) => {
      endWithTheRule(help, variableOf)
    })
  }
}

function assertOneOptionEach(cli: ICommand, variableOf: EnvApi['variableOf']): void {
  const taken = new Map<string, string>()
  for (const cmd of commandsWithin(cli)) {
    for (const option of cmd.options) {
      const variable = variableOf(option, cmd)
      if (variable === undefined) {
        continue
      }
      const optionPath = `${namesFromRoot(cmd).join(' ')} --${option.long}`
      const other = taken.get(variable)
      if (other) {
        throw new Error(`The variable ${variable} is of two options: ${other} and ${optionPath}.`)
      }
      taken.set(variable, optionPath)
    }
  }
}

// one line for all, as each option with its variable would make the help long
function endWithTheRule(help: Help, variableOf: EnvApi['variableOf']): void {
  const render = help.render.bind(help)
  help.render = () => {
    const example = exampleOption(help, variableOf)
    if (!example) {
      return render()
    }
    const variable = variableOf(example, help.effectiveCommand())
    const line = `An option has an environment variable too: --${example.long} is ${variable}.`
    return `${render()}\n${help.fitToWidth(line, help.helpWidth)}\n`
  }
}

// the first listed that the command declares, else the first that it inherits
function exampleOption(help: Help, variableOf: EnvApi['variableOf']): Option | undefined {
  const cmd = help.effectiveCommand()
  const listed = help.visibleOptions().filter((option) => {
    return variableOf(option, cmd) !== undefined
  })
  const declared = listed.find(({ long }) => {
    return cmd.options.some((option) => {
      return option.long === long
    })
  })
  return declared ?? listed[0]
}
