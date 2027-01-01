import type { GivenOption } from '@bemoje/cli/GivenOption'

/** What an app says of its presets. */
export type PresetsSettings = {
  /** what to write in place of a word of a preset that cannot be read, as one that is no option any more */
  hintFor?: (word: string) => string | undefined
  /** throws for options that the app will not save */
  assertSavable?: (given: readonly GivenOption[]) => void
  /** throws for a value that the command refuses as it runs: `config check` lists the preset that holds one */
  assertValues?: (given: readonly GivenOption[]) => void
  /** the command reads every preset as it runs, so one that cannot be read stops it: said by `config check` */
  readsEveryPreset?: boolean
}
