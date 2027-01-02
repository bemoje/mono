import type { CliWithConfig } from '../../types/CliWithConfig'
import type { CommandWithDefaults } from '../defaults/CommandWithDefaults'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigSettings } from '../../types/ConfigSettings'
import type { ConfigState } from './ConfigState'
import { isOfPresetsOrNoCommand } from '../mistakes/isOfPresetsOrNoCommand'
import { makeConfigFile } from './makeConfigFile'
import util from 'node:util'

/**
 * Creates the config file that a change of the presets is saved with. A mistake in the defaults of a command does not
 * stop that. A mistake in the presets does, and so does a mistake that belongs to no command.
 *
 * For a config that the app upgrades, every mistake stops it. A value with a mistake could get lost when the upgraded
 * config is saved.
 */
export function makeConfigFileForUpdate(
  cli: CliWithConfig,
  state: ConfigState,
  commands: ReadonlyMap<string, CommandWithDefaults> | undefined
): ConfigFile<object> {
  const { upgrade, hasMoved } = watchedUpgradeOf(state.settings.upgrade)
  return makeConfigFile(cli, state, commands, {
    upgrade,
    isFatal: (mistake) => {
      return hasMoved() || isOfPresetsOrNoCommand(mistake, state)
    },
  })
}

// this wraps the upgrade of the app, and remembers whether it changed the
// config
function watchedUpgradeOf(upgrade: ConfigSettings['upgrade']): {
  upgrade: ConfigSettings['upgrade']
  hasMoved: () => boolean
} {
  let isMoved = false
  return {
    upgrade:
      upgrade &&
      ((content, app) => {
        // a copy, because an upgrade may change the content that it gets
        const before = structuredClone(content)
        const upgraded = upgrade(content, app)
        isMoved = !util.isDeepStrictEqual(before, upgraded)
        return upgraded
      }),
    hasMoved: () => {
      return isMoved
    },
  }
}
