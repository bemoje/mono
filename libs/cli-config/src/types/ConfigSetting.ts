import type { ICommand } from '@bemoje/cli/ICommand'
import type { ListedMistake } from './ListedMistake'

/** A setting that a plugin has the config file keep. */
export type ConfigSetting<T> = {
  /** as the file has it now, which writes nothing. Throws for a mistake in the setting, and for one of no command */
  read: () => T
  /** writes what `change` makes of it: not over such a mistake, nor while a config of an earlier shape has any */
  update: (change: (value: T) => T) => void
  /** names a command that reads it: a mistake in the setting stops it, and those below it */
  addReader: (cmd: ICommand) => void
  /** has `config check` also list what is wrong with the setting as it is written */
  addCheck: (check: (written: unknown) => ListedMistake[]) => void
}
