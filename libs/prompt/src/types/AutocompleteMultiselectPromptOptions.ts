import type { AutocompleteMultiSelectOptions } from '@clack/prompts'

/** What `AutocompleteMultiselectPrompt` is given: the options of the prompt of `@clack/prompts`, a footer and the input to start with. */
export type AutocompleteMultiselectPromptOptions<Value> = AutocompleteMultiSelectOptions<Value> & {
  /** lines under the options while the prompt is open, made for each frame anew; none when it gives nothing */
  footer?: () => string | undefined
  /** what is typed when the prompt opens */
  initialUserInput?: string
  /** another key that submits, ctrl and the letter `key`, when `when` gives true for what it would submit; `label` says what it does */
  /** what to say when no option matches what is typed: 'No matches' when not given, nothing when it gives nothing */
  noMatches?: () => string | undefined
  /** what was typed before, the last last: alt+up/down or page up/down type it */
  history?: string[]
  secondConfirm?: { key: string; label: string; when?: (values: Value[]) => boolean }
}
