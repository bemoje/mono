import type { ICommand } from '@bemoje/cli/ICommand'

/** A setting that a plugin has the config file keep. */
export type ConfigSetting<T> = {
  /** as the file has it now. Throws for a mistake in the setting, and for one that is of no command */
  read: () => T
  /** writes what `change` makes of it: not over such a mistake, nor while a config of an earlier shape has any */
  update: (change: (value: T) => T) => void
  /** names a command that reads it: a mistake in the setting stops it, and those below it */
  addReader: (cmd: ICommand) => void
}
