import type { CliWithConfig } from '../../types/CliWithConfig'
import type { ConfigState } from '../file/ConfigState'
import type { PresetStore } from './PresetStore'
import type { PresetSections } from './PresetSections'
import { commandKeyOf } from '../mistakes/commandKeyOf'
import { readyStateOf } from '../file/readyStateOf'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import { loadWithMistakes } from '../file/loadWithMistakes'
import { makeConfigFileForUpdate } from '../file/makeConfigFileForUpdate'
import { stoppedErrorOf } from '../mistakes/stoppedErrorOf'
import { acceptsPresets } from './acceptsPresets'
import { writtenDefaultOf } from '../defaults/writtenDefaultOf'

type Content = { presets: PresetSections }

/** The presets in the config of the CLI, by the state of its plugin. */
export function createPresetStore(cli: CliWithConfig, state: ConfigState): PresetStore {
  const { presets } = state.settings
  const reader = () => {
    return readyStateOf(cli, state).reader
  }
  const accepts: PresetStore['accepts'] = (cmd) => {
    return acceptsPresets(cmd, state)
  }
  // one with subcommands runs nothing itself
  const hasOptions: PresetStore['hasOptions'] = (cmd) => {
    return accepts(cmd) && !Object.keys(cmd.commands).length
  }
  return {
    // made only for a config that takes presets
    settings: presets === true ? {} : presets!,
    accepts,
    hasOptions,
    acceptingCommands: () => {
      // there once the file is loaded, which comes before every run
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
      makeConfigFileForUpdate(cli, state, commands).update((config) => {
        return { ...config, presets: change((config as Content).presets) }
      })
    },
    // without defaults the file may still say some, which nothing reads
    writtenDefaultOf: (cmd) => {
      return state.settings.defaults && hasOptions(cmd) ? writtenDefaultOf(cmd, 'presets', reader()) : undefined
    },
  }
}
