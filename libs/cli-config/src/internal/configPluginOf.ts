import type { CliWithConfig } from '../types/CliWithConfig'
import type { Command } from '@bemoje/cli/Command'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigPlugin } from '../types/ConfigPlugin'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { KeptConfig } from './KeptConfig'
import type { TSchema } from '@sinclair/typebox'
import { configSettingOf } from './configSettingOf'
import { defaultsKeyOf } from '../defaultsKeyOf'
import { errorFor } from './errorFor'
import { makeConfigFile } from './makeConfigFile'
import { withDefaultsOf } from './withDefaultsOf'
import { writtenDefaultOf } from './writtenDefaultOf'

/** What the config puts on the root, by what it keeps of the CLI. `withConfig` is the root, once it has it. */
export function configPluginOf(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  cli: Command<any, any, any, any>,
  kept: KeptConfig,
  withConfig: () => CliWithConfig
): ConfigPlugin {
  const there = (file: ConfigFile<object> | undefined): ConfigFile<object> => {
    if (!file) {
      throw new Error(`The config file of \`${cli.name}\` is there once its commands are complete.`)
    }
    return file
  }
  const file = () => {
    return there(kept.file)
  }
  const reader = () => {
    return there(kept.reader)
  }
  return {
    cli,
    command: kept.command,
    get file() {
      return file()
    },
    addSetting: <T extends object>(name: string, schema: TSchema, taker: ICommand) => {
      // the defaults are a setting of the root
      const other = name === 'defaults' ? cli : kept.added.get(name)?.taker
      if (other) {
        throw new Error(
          `The setting \`${name}\` is of one command: not of both ${defaultsKeyOf(other)} and ${defaultsKeyOf(taker)}.`
        )
      }
      kept.added.set(name, { schema, taker, readers: [] })
      const fileToUpdate = () => {
        return makeConfigFile(withConfig(), kept, { setting: name })
      }
      return configSettingOf<T>(name, kept, { reader, fileToUpdate })
    },
    errorFor: (cmd) => {
      return errorFor(cmd, kept)
    },
    writtenDefaultOf: (cmd, name) => {
      // without them the file may still say some, which nothing reads
      return kept.settings.defaults ? writtenDefaultOf(cmd, name, reader()) : undefined
    },
    withDefaultsOf: (content, cmd, values) => {
      return withDefaultsOf(content, cmd, values, kept.replacedDefaults)
    },
  }
}
