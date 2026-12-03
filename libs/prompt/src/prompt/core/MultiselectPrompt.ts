import { AbstractUserPrompt } from './AbstractUserPrompt'
import type { IChoice } from '../additions/searchPrompt/core/IChoice'
import type { IMultiselectPrompt } from './PromptTypes'
import type { Options as PromptsOptions } from 'prompts'
import type { TFormat } from './PromptTypes'
import type { TOnRender } from './PromptTypes'

/**
 * Interactive multiselect user prompts in the terminal.
 */
export class MultiselectPrompt extends AbstractUserPrompt<IMultiselectPrompt<number>, string[]> {
  /**
   * @param type - The type of prompt
   * @param message - The message to display to the user
   */
  constructor(message: string) {
    super('multiselect', message)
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
  choices(choices: IChoice<number>[]): this
  choices(choices: string[] | IChoice<number>[]) {
    this.data.choices = choices.map((choice, i) =>
      typeof choice === 'string'
        ? { title: choice, value: i, disabled: false, selected: false, description: `[${i}] ${choice}` }
        : { value: i, disabled: false, selected: false, description: `[${i}] ${choice.title}`, ...choice }
    )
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
   * Receive user input. The returned value will be added to the response object
   */
  format(format: TFormat<number>) {
    this.data.format = format
    return this
  }

  /**
   * Prompt user and receive user input. The returned value will be added to the response object
   */
  override async run(options?: PromptsOptions): Promise<string[]> {
    const choices = this.data.choices
    if (!choices) {
      throw new Error('Choices are required')
    }
    // A choice is found by its value: that is its index only if it was given no value of its own. There are no
    // values when the prompt is cancelled, and nothing is returned then, as from the other prompts.
    const values = (await this.ask(options)) as number[] | undefined
    return values?.map((value) => choices.find((choice) => choice.value === value)?.title) as string[]
  }
}
