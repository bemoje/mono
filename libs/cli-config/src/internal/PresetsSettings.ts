import type { GivenOption } from '@bemoje/cli/GivenOption'
import type { Option } from '@bemoje/cli/Option'

/** What an app says of its presets. */
export type PresetsSettings = {
  /** those that a preset may hold, besides the presets it names: what they say of bare words is ignored */
  options: readonly Option[]
  /** how the user calls the command of the presets, for the messages */
  command: string
  /** what to write in place of a word of a preset that cannot be read, as one that is no option any more */
  hintFor?: (word: string) => string | undefined
  /** throws for options that the app will not save */
  assertSavable?: (given: readonly GivenOption[]) => void
}
