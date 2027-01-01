import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigSetting } from '../types/ConfigSetting'
import { InvalidConfigError } from './InvalidConfigError'
import type { KeptConfig } from './KeptConfig'
import { isOfSettingOrNoCommand } from './isOfSettingOrNoCommand'
import { loadWithMistakes } from './loadWithMistakes'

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
      const { content, mistakes } = loadWithMistakes(file())
      const refused = mistakes.filter((mistake) => {
        return isOfSettingOrNoCommand(mistake, name, kept)
      })
      if (refused.length) {
        throw new InvalidConfigError(refused)
      }
      return (content as Content)[name]
    },
    update: (change) => {
      fileToUpdate().update((config) => {
        return { ...config, [name]: change((config as Content)[name]) }
      })
    },
  }
}
