import type { AutocompleteMultiSelectOptions } from '@clack/prompts'

/** What `AutocompleteMultiselectPrompt` is given: the options of the prompt of `@clack/prompts`, a footer and the input to start with. */
export type AutocompleteMultiselectPromptOptions<Value> = AutocompleteMultiSelectOptions<Value> & {
  /** a line under the options while the prompt is open, made for each frame anew; none when it gives nothing */
  footer?: () => string | undefined
  /** what is typed when the prompt opens */
  initialUserInput?: string
}
