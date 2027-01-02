import type { CliWithConfig } from '../../types/CliWithConfig'
import type { ConfigState } from '../file/ConfigState'
import type { KeptPresets } from './KeptPresets'
import type { PresetParts } from './PresetParts'
import { commandKeyOf } from '../mistakes/commandKeyOf'
import { completedOf } from '../file/completedOf'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { getCommandAndAncestors } from '@bemoje/cli/getCommandAndAncestors'
import { loadWithMistakes } from '../file/loadWithMistakes'
import { makeConfigFileForUpdate } from '../file/makeConfigFileForUpdate'
import { stoppedErrorOf } from '../mistakes/stoppedErrorOf'
import { takesPresets } from './takesPresets'
import { writtenDefaultOf } from '../defaults/writtenDefaultOf'

type Content = { presets: PresetParts }

/** The presets in the config of the CLI, by the state of its plugin. */
export function keptPresetsOf(cli: CliWithConfig, state: ConfigState): KeptPresets {
  const { presets } = state.settings
  const reader = () => {
    return completedOf(cli, state).reader
  }
  const takes: KeptPresets['takes'] = (cmd) => {
    return takesPresets(cmd, state)
  }
  // one with subcommands runs nothing itself
  const hasOptions: KeptPresets['hasOptions'] = (cmd) => {
    return takes(cmd) && !Object.keys(cmd.commands).length
  }
  return {
    // made only for a config that takes presets
    settings: presets === true ? {} : presets!,
    takes,
    hasOptions,
    takers: () => {
      // there once the file is loaded, which comes before every run
      return [...state.presetTakers!.values()]
    },
    read: (cmd) => {
      const { content, mistakes } = loadWithMistakes(reader())
      const keys = cmd && getCommandAndAncestors(cmd).map(defaultsKeyOf)
      const refused = mistakes.filter((mistake) => {
        const key = commandKeyOf(mistake, state)
        return key === undefined || (mistake.place[0] === 'presets' && (!keys || keys.includes(key)))
      })
      if (refused.length) {
        throw stoppedErrorOf(refused, state)
      }
      return (content as Content).presets
    },
    update: (change) => {
      const { commands } = completedOf(cli, state)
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
