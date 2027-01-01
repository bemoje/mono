import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigSetting } from '../../types/ConfigSetting'
import type { KeptConfig } from './KeptConfig'
import { isOfSettingOrNoCommand } from '../mistakes/isOfSettingOrNoCommand'
import { loadWithMistakes } from './loadWithMistakes'
import { stoppedErrorOf } from '../mistakes/stoppedErrorOf'

type Files = {
  /** refuses any mistake, and writes nothing */
  reader: () => ConfigFile<object>
  /** refuses those that an update of the setting may not write over */
  fileToUpdate: () => ConfigFile<object>
}

/** The setting of the name in the config file of a CLI, which has been added to those kept. */
export function configSettingOf<T extends object>(
  name: string,
  kept: KeptConfig,
  { reader, fileToUpdate }: Files
): ConfigSetting<T> {
  // there is one: it was just added
  const added = kept.added.get(name)!
  // the schema of the setting has checked that it is what the plugin takes
  type Content = Record<string, T>
  return {
    read: () => {
      const { content, mistakes } = loadWithMistakes(reader())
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
    addReader: (cmd) => {
      added.readers.push(cmd)
    },
    addCheck: (check) => {
      added.check = check
    },
  }
}
