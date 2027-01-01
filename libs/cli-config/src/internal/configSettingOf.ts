import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigSetting } from '../types/ConfigSetting'
import type { KeptConfig } from './KeptConfig'
import { isOfSettingOrNoCommand } from './isOfSettingOrNoCommand'
import { loadWithMistakes } from './loadWithMistakes'
import { stoppedErrorOf } from './stoppedErrorOf'

type Files = {
  /** refuses any mistake */
  file: () => ConfigFile<object>
  /** refuses those that an update of the setting may not write over */
  fileToUpdate: () => ConfigFile<object>
}

/** How the setting of the name in the config file of a CLI is read and updated. */
export function configSettingOf<T extends object>(
  name: string,
  kept: KeptConfig,
  { file, fileToUpdate }: Files
): Pick<ConfigSetting<T>, 'read' | 'update'> {
  // the schema of the setting has checked that it is what the plugin takes
  type Content = Record<string, T>
  return {
    read: () => {
      const { content, mistakes } = loadWithMistakes(file())
      const refused = mistakes.filter((mistake) => {
        return isOfSettingOrNoCommand(mistake, name, kept)
      })
      if (refused.length) {
        throw stoppedErrorOf(refused, kept)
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
