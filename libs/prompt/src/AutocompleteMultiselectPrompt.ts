import type { AutocompleteMultiselectPromptOptions } from './types/AutocompleteMultiselectPromptOptions'
import { AutocompletePrompt } from '@clack/core'
import type { CANCEL_SYMBOL } from '@clack/core'
import type { Key } from 'node:readline'
import type { Option } from '@clack/prompts'
import { S_BAR } from '@clack/prompts'
import { S_BAR_END } from '@clack/prompts'
import { S_CHECKBOX_INACTIVE } from '@clack/prompts'
import { S_CHECKBOX_SELECTED } from '@clack/prompts'
import colors from 'ansi-colors'
import { limitOptions } from '@clack/prompts'
import { runValidation } from '@clack/core'
import { styleText } from 'node:util'
import { symbol } from '@clack/prompts'

/**
 * The autocomplete multiselect prompt of `@clack/prompts`, as a class: what is typed narrows the options, space
 * (de)selects the one at the cursor, ctrl+a (de)selects every option shown, and enter with nothing selected selects
 * the one at the cursor, or every option shown when typing, and submits. `options` may be a function, called with the
 * prompt as `this` each time what is typed changes, to find the options for it.
 */
export class AutocompleteMultiselectPrompt<Value> extends AutocompletePrompt<Option<Value>> {
  protected readonly filter: (search: string, option: Option<Value>) => boolean

  constructor(opts: AutocompleteMultiselectPromptOptions<Value>) {
    const filter = opts.filter ?? ((search: string, opt: Option<Value>) => getFilteredOption(search, opt))
    super({
      options: opts.options,
      multiple: true,
      filter,
      validate: () => {
        if (opts.required && this.selectedValues.length === 0) {
          return 'Please select at least one item'
        }
        if (opts.validate) {
          // A function or a Standard Schema: runValidation runs either
          return runValidation(opts.validate, this.selectedValues)
        }
        return
      },
      initialValue: opts.initialValues,
      initialUserInput: opts.initialUserInput,
      signal: opts.signal,
      input: opts.input,
      output: opts.output,
      render: renderAutocompleteMultiselect(opts),
    })
    this.filter = filter
  }

  /**
   * Finds the options for what is typed anew, and draws the prompt again: for options that are found after `options`
   * returned, as by a search that runs in the background. The cursor stays at its place in the list, so options found
   * later go after those shown, to keep the one at the cursor there. Once the prompt is closed, it does nothing.
   */
  refresh(): void {
    if (this.state === 'submit' || this.state === 'cancel') {
      return
    }
    const search = this.userInput
    this.filteredOptions = this.options.filter((option) => !search || this.filter(search, option))
    this.focusedValue = this.filteredOptions[this.cursor]?.value
    // A private method to TypeScript only: the prompt draws itself with it
    ;(this as unknown as { render(): void }).render()
  }

  /** Shows the prompt: resolves to the values selected, or the cancel symbol (`isCancel` of `@clack/prompts`). */
  start(): Promise<Value[] | typeof CANCEL_SYMBOL> {
    this.addReturnKeypressListener()
    this.addCtrlAKeypressListener()
    return this.prompt() as Promise<Value[] | typeof CANCEL_SYMBOL>
  }

  protected addCtrlAKeypressListener() {
    this.input.on('keypress', (_, key: Key) => {
      if (key.name === 'a' && key.ctrl) {
        const allSelected = this.filteredOptions.every((option) => this.selectedValues.includes(option.value))
        if (allSelected) {
          this.selectedValues.forEach((value) => {
            this.toggleSelected(value)
          })
        } else {
          this.filteredOptions.forEach((option) => {
            if (!this.selectedValues.includes(option.value)) {
              this.toggleSelected(option.value)
            }
          })
        }
      }
    })
  }

  protected addReturnKeypressListener() {
    this.input.on('keypress', (_, key: Key) => {
      if (key.name === 'return' && this.selectedValues.length === 0) {
        if (!this.isNavigating) {
          this.selectedValues = this.filteredOptions.map((option) => option.value)
        } else if (this.focusedValue !== undefined) {
          this.toggleSelected(this.focusedValue)
        }
      }
    })
  }
}

function getFilteredOption<T>(searchText: string, option: Option<T>): boolean {
  const label = (option.label ?? String(option.value)).toLowerCase()
  const hint = (option.hint ?? '').toLowerCase()
  const value = String(option.value).toLowerCase()
  const term = searchText.toLowerCase()

  return label.includes(term) || hint.includes(term) || value.includes(term)
}

function formatOptionDefault<Value>(option: Option<Value>, active: boolean, selectedValues: Value[]) {
  const isSelected = selectedValues.includes(option.value)
  const label = option.label ?? String(option.value)
  const hint = option.hint ? ` ${option.hint}` : ''
  const checkbox = isSelected ? styleText('green', S_CHECKBOX_SELECTED) : styleText('dim', S_CHECKBOX_INACTIVE)

  if (option.disabled) {
    return `${styleText('gray', S_CHECKBOX_INACTIVE)} ${styleText(['strikethrough', 'gray'], label)}`
  }
  if (active) {
    return `${checkbox} ${colors.underline.cyan(label)}${colors.gray(hint)}`
  }
  return `${checkbox} ${styleText('gray', label)}${colors.dim.gray(hint)}`
}

function renderAutocompleteMultiselect<Value>(opts: AutocompleteMultiselectPromptOptions<Value>) {
  return function render(this: AutocompleteMultiselectPrompt<Value>) {
    // Title and symbol
    const title = `${styleText('gray', S_BAR)}\n${symbol(this.state)}  ${opts.message}\n`

    const userInput = this.userInput
    const placeholder = opts.placeholder
    const showPlaceholder = userInput === '' && placeholder !== undefined

    // Search input display
    const searchText =
      this.isNavigating || showPlaceholder
        ? showPlaceholder
          ? placeholder
          : userInput // Just show plain text when in navigation mode
        : this.userInputWithCursor

    // Render prompt state
    switch (this.state) {
      case 'submit': {
        return `${title}${styleText('gray', S_BAR)}  ${styleText('dim', `${this.selectedValues.length} items selected`)}`
      }
      case 'cancel': {
        return `${title}${styleText('gray', S_BAR)}  ${styleText(['strikethrough', 'dim'], userInput)}`
      }
      default: {
        const barStyle = this.state === 'error' ? 'yellow' : 'cyan'
        // Instructions
        const instructions = [
          `${styleText('magenta', '↑/↓')} navigate`,
          `${styleText('magenta', 'Space')} (de)select`,
          `${styleText('magenta', 'Ctrl + A:')} (de)select all`,
          `${styleText('magenta', 'Enter:')} ${
            this.selectedValues.length > 0
              ? 'confirm'
              : this.isNavigating
                ? 'select and confirm'
                : 'select all and confirm'
          }`,
        ]

        // No results message
        const noResults =
          this.filteredOptions.length === 0 && userInput
            ? [`${styleText(barStyle, S_BAR)}  ${styleText('yellow', 'No matches')}`]
            : []

        const errorMessage =
          this.state === 'error' ? [`${styleText(barStyle, S_BAR)}  ${styleText('yellow', this.error)}`] : []

        // Calculate header and footer line counts for rowPadding
        const headerLines = [
          ...`${title}${styleText(barStyle, S_BAR)}`.split('\n'),
          `${styleText(barStyle, S_BAR)}  ${searchText}`,
          ...noResults,
          ...errorMessage,
        ]
        const footer = opts.footer?.()
        const footerLines = [
          ...(footer
            ? footer.split('\n').map((line) => `${styleText(barStyle, S_BAR)}  ${styleText('dim', line)}`)
            : []),
          `${styleText(barStyle, S_BAR)}  ${instructions.join(' | ')}`,
          styleText(barStyle, S_BAR_END),
        ]

        // Get limited options for display
        const displayOptions = limitOptions({
          cursor: this.cursor,
          options: this.filteredOptions,
          style: (option, active) => formatOptionDefault(option, active, this.selectedValues),
          maxItems: opts.maxItems,
          output: opts.output,
          rowPadding: headerLines.length + footerLines.length,
        })

        // Build the prompt display
        return [
          ...headerLines,
          ...displayOptions.map((option) => `${styleText(barStyle, S_BAR)}  ${option}`),
          ...footerLines,
        ].join('\n')
      }
    }
  }
}
