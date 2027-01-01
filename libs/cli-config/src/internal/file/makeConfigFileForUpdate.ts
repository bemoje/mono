import type { CliWithConfig } from '../../types/CliWithConfig'
import type { CommandWithDefaults } from '../defaults/CommandWithDefaults'
import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConfigSettings } from '../../types/ConfigSettings'
import type { ConfigState } from './ConfigState'
import { isOfSettingOrNoCommand } from '../mistakes/isOfSettingOrNoCommand'
import { makeConfigFile } from './makeConfigFile'
import util from 'node:util'

/**
 * The config file of the CLI to change a setting in. It refuses only the mistakes of the setting or of no command, but
 * any of a config of an earlier shape, which would lose what has no sound place in that of now.
 */
export function makeConfigFileForUpdate(
  cli: CliWithConfig,
  state: ConfigState,
  commands: ReadonlyMap<string, CommandWithDefaults> | undefined,
  setting: string
): ConfigFile<object> {
  const { upgrade, hasMoved } = watchedUpgradeOf(state.settings.upgrade)
  return makeConfigFile(cli, state, commands, {
    upgrade,
    isRefused: (mistake) => {
      return hasMoved() || isOfSettingOrNoCommand(mistake, setting, state)
    },
  })
}

// the upgrade of the app, and whether it has moved anything
function watchedUpgradeOf(upgrade: ConfigSettings['upgrade']): {
  upgrade: ConfigSettings['upgrade']
  hasMoved: () => boolean
} {
  let isMoved = false
  return {
    upgrade:
      upgrade &&
      ((content, app) => {
        // also an upgrade that changes what it is handed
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
