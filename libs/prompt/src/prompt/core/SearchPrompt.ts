import { AbstractUserPrompt } from './AbstractUserPrompt'
import type { IAutocompletePrompt } from './PromptTypes'
import type { ISearchPromptFilteringOptions } from '../additions/searchPrompt/core/ISearchPromptFilteringOptions'
import type { ISearchPromptOptions } from '../additions/searchPrompt/core/ISearchPromptOptions'
import type { ISearchPromptResult } from '../additions/searchPrompt/core/ISearchPromptResult'
import type { Options as PromptsOptions } from 'prompts'
import type { TFormat } from './PromptTypes'
import type { TStyle } from './PromptTypes'
import { cloneDeep } from 'es-toolkit/object'
import { searchPrompt } from '../additions/searchPrompt/searchPrompt'

// The choices and the options that only a search prompt has. They are properties of the data that are not
// enumerable, which keeps them out of what `getData` returns.
const SEARCH_OPTIONS = ['choices', 'searchStopSequence', 'filtering', 'preRender', 'render'] as const

function setSearchOption(data: object, key: (typeof SEARCH_OPTIONS)[number], value: unknown) {
  // Writable and configurable, so that it can be set again.
  Object.defineProperty(data, key, { value, writable: true, configurable: true })
}

/**
 * Interactive autocomplete user prompts in the terminal.
 */
export class SearchPrompt<T extends string = string> extends AbstractUserPrompt<
  IAutocompletePrompt<T>,
  ISearchPromptResult
> {
  /**
   * @param type - The type of prompt
   * @param message - The message to display to the user
   */
  constructor(message: string) {
    super('autocomplete', message)
  }

  /**
   * An array of options/choices for the user to select.
   */
  choices(data: string[]) {
    setSearchOption(this.data, 'choices', ['>>'].concat(data))
    return this
  }

  /**
   * Default value
   */
  initial(initial: T) {
    this.data.initial = initial
    return this
  }

  /**
   * The first ESCAPE keypress will clear the input
   */
  clearFirst(clearFirst = true) {
    this.data.clearFirst = clearFirst
    return this
  }

  /**
   * Max number of results to show. Defaults to 25
   */
  limit(limit = 25) {
    this.data.limit = limit
    return this
  }

  /**
   * The delimiter to use to split the user input into keywords.
   * Defaults to ' ' (space).
   */
  separator(delim = ' ') {
    this.data.separator = delim
    return this
  }

  /**
   * When this string is encountered, the input coming after will not be considered for searching. Defaults to ' -- '
   */
  searchStopSequence(stop: string) {
    setSearchOption(this.data, 'searchStopSequence', stop)
    return this
  }

  /**
   * Filtering options.
   */
  filtering(filtering: ISearchPromptFilteringOptions) {
    setSearchOption(this.data, 'filtering', filtering)
    return this
  }

  /**
   * A function to pre-render each string in the search data before searching has begun.
   * This is useful if the same string formatting will be applied to all returned search results.
   *
   * @param original - The original (or pre-rendered) string.
   */
  preRender(preRender: (original: string[]) => string[]) {
    setSearchOption(this.data, 'preRender', preRender)
    return this
  }

  /**
   * A function to render the search results. It replaces the highlighting of the keywords.
   *
   * @param original - The words of the string, as pre-rendered if `preRender` is given.
   * @param keywords - The keywords that are searched for.
   */
  render(render: (original: string[], keywords: string[]) => string) {
    setSearchOption(this.data, 'render', render)
    return this
  }

  /**
   * Receive user input. The returned value will be added to the response object
   */
  format(format: TFormat<T>) {
    this.data.format = format
    return this
  }

  /**
   * Render style
   */
  style(style: TStyle = 'default') {
    this.data.style = style
    return this
  }

  /**
   * Create a copy of the this object, with the same choices and search options.
   */
  override clone() {
    const clone = super.clone()
    for (const key of SEARCH_OPTIONS) {
      if (key in this.data) {
        setSearchOption(clone.data, key, cloneDeep(Reflect.get(this.data, key)))
      }
    }
    return clone
  }

  override async run(options?: PromptsOptions) {
    const rval = await searchPrompt(
      this.data.choices as unknown as string[],
      this.data as ISearchPromptOptions,
      options
    )
    return rval
  }
}
