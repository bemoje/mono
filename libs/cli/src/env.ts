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
import type { isConfigurable } from './isConfigurable'
import { isConfigurableOn } from './isConfigurableOn'
import { namesFromRoot } from './internal/commands/namesFromRoot'
import { valueOfText } from './internal/values/valueOfText'

// the command has no plugin of this name yet
type PluginApisBefore = PluginApis & { env?: never }

/**
 * The plugin that gives each option an environment variable, which sets the option when the user does not type it.
 *
 * ```ts
 * cli.use(env({ prefix: 'APP' })) // APP_BUILD_OUT_DIR sets the --out-dir of `app build`
 * ```
 *
 * The name of the variable is the `prefix`, the names of the commands below the root down to the command that declares
 * the option, and the long flag. An option with an action, a built-in option and an option that is hidden from the
 * config have no variable: {@link isConfigurable} says which options can have one. The help of a command ends with a
 * line that names the variable of one of its options as an example.
 *
 * A variable wins over a config file when `env` is used before the plugin that reads the file, because the value
 * sources are asked in the order they were added.
 *
 * A flag is on for `'true'`, `'t'`, `'yes'`, `'y'` and `'1'`, in any case, and off for any other text. A list is split
 * at the commas.
 *
 * @throws When two options have the same variable. The error comes when the first command line is parsed or the first
 * help is rendered, so that it counts every option that a plugin adds.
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
          // the environment is an object too, so a name such as `'constructor'`
          // would find a property that is no variable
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
        throw new Error(`Two options read the variable ${variable}: ${other} and ${optionPath}.`)
      }
      taken.set(variable, optionPath)
    }
  }
}

// one line gives the rule, as a variable for each option would make the help
// long
function endWithTheRule(help: Help, variableOf: EnvApi['variableOf']): void {
  const render = help.render.bind(help)
  help.render = () => {
    const example = exampleOption(help, variableOf)
    if (!example) {
      return render()
    }
    const variable = variableOf(example, help.effectiveCommand())
    const line = `Each option can also be set by an environment variable: --${example.long} by ${variable}.`
    return `${render()}\n${help.fitToWidth(line, help.helpWidth)}\n`
  }
}

// this gives the first option in the list that the command declares, or else
// the first that it inherits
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
