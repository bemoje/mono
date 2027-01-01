import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ICommand } from '@bemoje/cli/ICommand'
import { configOf } from './internal/configOf'
import { defaultsKeyOf } from './defaultsKeyOf'

/** The config file of the CLI of the command. It is made of the commands, so it is there once they are complete. */
export function configFileOf(cmd: ICommand): ConfigFile<object> {
  const kept = configOf(cmd)
  if (!kept) {
    throw new Error(`\`${defaultsKeyOf(cmd)}\` has no config: use(config(...)) on the root.`)
  }
  if (!kept.file) {
    throw new Error(
      `The config ${kept.settings.filepath} is read by the commands of the app: it is there once they are ` +
        'complete, in an action or after the help is rendered.'
    )
  }
  return kept.file
}
