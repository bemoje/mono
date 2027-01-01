import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { ICommand } from '@bemoje/cli/ICommand'

/** What an app says of its presets, each time of those of one command. */
export type PresetsSettings = {
  /** what to write in place of a word of a preset that cannot be read, as one that is no option any more */
  hintFor?: (word: string, cmd: ICommand) => string | undefined
  /** throws for options that the app will not save */
  assertSavable?: (given: readonly GivenOption[], cmd: ICommand) => void
  /** throws for a value that the command refuses as it runs: `config check` lists the preset that holds one */
  assertValues?: (given: readonly GivenOption[], cmd: ICommand) => void
  /** whether the command reads every preset as it runs, so one that cannot be read stops it: `config check` says it */
  readsEveryPreset?: (cmd: ICommand) => boolean
}
