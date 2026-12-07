import { AbstractUserPrompt } from './AbstractUserPrompt'
import type { IAutocompleteMultiselectPrompt } from './types/IAutocompleteMultiselectPrompt'
import type { IChoice } from './types/IChoice'
import type { Options as PromptsOptions } from 'prompts'
import type { TOnRender } from './types/TOnRender'

/**
 * Interactive multiselect user prompts in the terminal.
 */
export class AutocompleteMultiselectPrompt extends AbstractUserPrompt<
  IAutocompleteMultiselectPrompt<string>,
  string[]
> {
  /**
   * @param type - The type of prompt
   * @param message - The message to display to the user
   */
  constructor(message: string) {
    super('autocompleteMultiselect', message)
    this.limit(40)
  }

  /**
   * On render callback. Keyword this refers to the current prompt
   */
  onRender(onRender: TOnRender) {
    this.data.onRender = onRender
    return this
  }

  /**
   * Prompt instructions to display
   */
  instructions(instructions: string) {
    this.data.instructions = instructions
    return this
  }

  /**
   * Max number of choices shown at once: the same as `optionsPerPage`, which prompts reads. Defaults to 40
   */
  limit(limit: number) {
    return this.optionsPerPage(limit)
  }

  /**
   * Hint to display to the user
   */
  hint(hint: string) {
    this.data.hint = hint
    return this
  }

  /**
   * Message to display when selecting a disabled option
   */
  warn(warn: string) {
    this.data.warn = warn
    return this
  }

  /**
   * An array of options/choices for the user to select.
   */
  choices(choices: string[]): this
  choices(choices: Omit<IChoice<string>, 'value'>[]): this
  choices(choices: string[] | Omit<IChoice<string>, 'value'>[]) {
    this.data.choices = choices.map((choice) => {
      if (typeof choice === 'string') {
        return { title: choice, value: choice }
      } else {
        const res = { value: choice.title, ...choice }
        return res
      }
    })
    return this
  }

  /**
   * Number of options displayed per page.
   */
  optionsPerPage(optionsPerPage = 10) {
    this.data.optionsPerPage = optionsPerPage
    return this
  }

  /**
   * Minimum number of choices to select - will display error.
   */
  min(min: number) {
    this.data.min = min
    return this
  }

  /**
   * Maximum number of choices to select
   */
  max(max: number) {
    this.data.max = max
    return this
  }

  /**
   * Prompt user and receive user input. Returns the values of the selected choices.
   */
  override async run(options?: PromptsOptions) {
    return (await this.ask(options)) as string[]
  }
}
