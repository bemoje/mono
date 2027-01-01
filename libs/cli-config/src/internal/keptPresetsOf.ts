import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { KeptPresets } from './KeptPresets'
import { configFileOf } from '../configFileOf'
import { configOf } from './configOf'
import { defaultsKeyOf } from '../defaultsKeyOf'
import { presetSettingsByCommand } from './presetSettingsByCommand'

/** The presets of the CLI of the command, which are there once its commands are complete. */
export function keptPresetsOf(cmd: ICommand): KeptPresets {
  const command = configOf(cmd)?.presetsCommand
  if (!command) {
    throw new Error(
      `\`${defaultsKeyOf(cmd)}\` has no presets: they need use(presets()) on one command and use(config(...)) on ` +
        'the root, and are there once the commands are complete.'
    )
  }
  return {
    ...presetSettingsByCommand.get(command),
    command,
    file: () => {
      // the command took presets, so the config has them
      return configFileOf(cmd) as unknown as ConfigFile<{ presets: Record<string, string> }>
    },
  }
}
