import type { CliWithConfig } from '../../types/CliWithConfig'
import type { Command } from '@bemoje/cli/Command'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigPlugin } from '../../types/ConfigPlugin'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { ConfigState } from './ConfigState'
import type { TSchema } from '@sinclair/typebox'
import { configSettingOf } from './configSettingOf'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { errorFor } from '../mistakes/errorFor'
import { makeConfigFile } from './makeConfigFile'
import { withDefaultsOf } from '../defaults/withDefaultsOf'
import { writtenDefaultOf } from '../defaults/writtenDefaultOf'

/** What the config puts on the root, by the state of the plugin. `withConfig` is the root, once it has it. */
export function configPluginOf(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cli: Command<any, any, any, any>,
  state: ConfigState,
  withConfig: () => CliWithConfig
): ConfigPlugin {
  const there = (file: ConfigFile<object> | undefined): ConfigFile<object> => {
    if (!file) {
      throw new Error(`The config file of \`${cli.name}\` is there once its commands are complete.`)
    }
    return file
  }
  const file = () => {
    return there(state.file)
  }
  const reader = () => {
    return there(state.reader)
  }
  return {
    cli,
    command: state.command,
    get file() {
      return file()
    },
    addSetting: <T extends object>(name: string, schema: TSchema, taker: ICommand) => {
      // the defaults are a setting of the root
      const other = name === 'defaults' ? cli : state.added.get(name)?.taker
      if (other) {
        throw new Error(
          `The setting \`${name}\` is of one command: not of both ${defaultsKeyOf(other)} and ${defaultsKeyOf(taker)}.`
        )
      }
      state.added.set(name, { schema, taker, readers: [] })
      const fileToUpdate = () => {
        return makeConfigFile(withConfig(), state, { setting: name })
      }
      return configSettingOf<T>(name, state, { reader, fileToUpdate })
    },
    errorFor: (cmd) => {
      return errorFor(cmd, state)
    },
    writtenDefaultOf: (cmd, name) => {
      // without them the file may still say some, which nothing reads
      return state.settings.defaults ? writtenDefaultOf(cmd, name, reader()) : undefined
    },
    withDefaultsOf,
  }
}
