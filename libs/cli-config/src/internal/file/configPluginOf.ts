import type { CliWithConfig } from '../../types/CliWithConfig'
import type { Command } from '@bemoje/cli/Command'
import type { ConfigPlugin } from '../../types/ConfigPlugin'
import type { ConfigState } from './ConfigState'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { TSchema } from '@sinclair/typebox'
import { completedOf } from './completedOf'
import { configSettingOf } from './configSettingOf'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { errorFor } from '../mistakes/errorFor'
import { makeConfigFileForUpdate } from './makeConfigFileForUpdate'
import { withDefaultsOf } from '../defaults/withDefaultsOf'
import { writtenDefaultOf } from '../defaults/writtenDefaultOf'

/** What the config puts on the root, by the state of the plugin. `withConfig` is the root, once it has it. */
export function configPluginOf(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cli: Command<any, any, any, any>,
  state: ConfigState,
  withConfig: () => CliWithConfig
): ConfigPlugin {
  const completed = () => {
    return completedOf(cli, state)
  }
  const reader = () => {
    return completed().reader
  }
  return {
    cli,
    command: state.command,
    get file() {
      return completed().file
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
        // also before the commands are complete, then without their defaults
        return makeConfigFileForUpdate(withConfig(), state, state.completed?.commands, name)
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
