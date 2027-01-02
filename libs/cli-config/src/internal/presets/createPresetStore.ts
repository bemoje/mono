import type { CliWithConfig } from '../../types/CliWithConfig'
import type { ConfigState } from '../file/ConfigState'
import type { PresetStore } from './PresetStore'
import type { PresetSections } from './PresetSections'
import { InvalidConfigError } from '../mistakes/InvalidConfigError'
import { commandKeyOf } from '../mistakes/commandKeyOf'
import { readyStateOf } from '../file/readyStateOf'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import { loadWithMistakes } from '../file/loadWithMistakes'
import { makeConfigFileForUpdate } from '../file/makeConfigFileForUpdate'
import { stoppedErrorOf } from '../mistakes/stoppedErrorOf'
import { toError } from '@bemoje/fn/toError'
import { acceptsPresets } from './acceptsPresets'
import { writtenDefaultOf } from '../defaults/writtenDefaultOf'
import type { config } from '../../config'

type Content = { presets: PresetSections }

/**
 * Creates the object that reads and changes the presets in the config file of an app. It uses the `state` of the
 * `config` plugin.
 */
export function createPresetStore(cli: CliWithConfig, state: ConfigState): PresetStore {
  const { presets } = state.settings
  const reader = () => {
    return readyStateOf(cli, state).reader
  }
  const accepts: PresetStore['accepts'] = (cmd) => {
    return acceptsPresets(cmd, state)
  }
  // a command with subcommands runs nothing itself
  const hasOptions: PresetStore['hasOptions'] = (cmd) => {
    return accepts(cmd) && !Object.keys(cmd.commands).length
  }
  return {
    // the setting is there, because this is called only for an app with presets
    settings: presets === true ? {} : presets!,
    accepts,
    hasOptions,
    acceptingCommands: () => {
      // the map is there, because the config is loaded before any command runs
      return [...state.commandsAcceptingPresets!.values()]
    },
    read: (cmd) => {
      const { content, mistakes } = loadWithMistakes(reader())
      const keys = cmd && getCommandAndAncestors(cmd).map(defaultsKeyOf)
      const fatal = mistakes.filter((mistake) => {
        const key = commandKeyOf(mistake, state)
        return key === undefined || (mistake.place[0] === 'presets' && (!keys || keys.includes(key)))
      })
      if (fatal.length) {
        throw stoppedErrorOf(fatal, state)
      }
      return (content as Content).presets
    },
    update: (change) => {
      const { commands } = readyStateOf(cli, state)
      try {
        makeConfigFileForUpdate(cli, state, commands).update((config) => {
          return { ...config, presets: change((config as Content).presets) }
        })
      } catch (error) {
        if (error instanceof InvalidConfigError) {
          throw stoppedErrorOf(error.mistakes, state)
        }
        throw toError(error)
      }
    },
    // an app without defaults in its config may still find some in the file,
    // and ignores them
    writtenDefaultOf: (cmd) => {
      return state.settings.defaults && hasOptions(cmd) ? writtenDefaultOf(cmd, 'presets', reader()) : undefined
    },
  }
}
