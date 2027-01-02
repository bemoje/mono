import type { ICommand } from '@bemoje/cli/ICommand'
import type { ParsedInput } from '@bemoje/cli/ParsedInput'

/** What an app says of its presets, each time of those of one command. */
export type PresetsSettings = {
  /** what to write in place of a word of a preset that cannot be read, as one that is no option any more */
  hintFor?: (item: string, cmd: ICommand) => string | undefined
  /** throws for options and arguments that the app will not save */
  assertSavable?: (input: ParsedInput, cmd: ICommand) => void
  /** throws for a value that the command refuses as it runs: `config check` lists the preset that holds one */
  assertValues?: (input: ParsedInput, cmd: ICommand) => void
  /** whether the command reads every preset as it runs, so one that cannot be read stops it: `config check` says it */
  parsesEveryPreset?: (cmd: ICommand) => boolean
}
