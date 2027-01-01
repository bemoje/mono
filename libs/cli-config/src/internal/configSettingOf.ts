import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigSetting } from '../types/ConfigSetting'
import { InvalidConfigError } from './InvalidConfigError'
import type { KeptConfig } from './KeptConfig'
import { isOfSettingOrNoCommand } from './isOfSettingOrNoCommand'
import { toError } from '@bemoje/fn/toError'

type Files = {
  /** refuses any mistake */
  file: () => ConfigFile<object>
  /** refuses those that an update of the setting may not write over */
  fileToUpdate: () => ConfigFile<object>
}

/** The setting of the name in the config file of a CLI. */
export function configSettingOf<T extends object>(
  name: string,
  kept: KeptConfig,
  { file, fileToUpdate }: Files
): ConfigSetting<T> {
  // the schema of the setting has checked that it is what the plugin takes
  type Content = Record<string, T>
  return {
    read: () => {
      try {
        return (file().loadOrDefaults() as Content)[name]
      } catch (error) {
        const failure = toError(error)
        if (!(failure instanceof InvalidConfigError)) {
          throw failure
        }
        const refused = failure.mistakes.filter((mistake) => {
          return isOfSettingOrNoCommand(mistake, name, kept)
        })
        if (refused.length) {
          throw new InvalidConfigError(refused, failure.content)
        }
        return (failure.content as Content)[name]
      }
    },
    update: (change) => {
      fileToUpdate().update((config) => {
        return { ...config, [name]: change((config as Content)[name]) }
      })
    },
  }
}
