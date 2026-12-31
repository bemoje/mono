import type { AutocompleteMultiselectPromptOptions } from './types/AutocompleteMultiselectPromptOptions'
import { AutocompletePrompt } from '@clack/core'
import type { CANCEL_SYMBOL } from '@clack/core'
import type { Interface } from 'node:readline'
import type { Key } from 'node:readline'
import type { Option } from '@clack/prompts'
import { S_BAR } from '@clack/prompts'
import { S_BAR_END } from '@clack/prompts'
import { S_CHECKBOX_INACTIVE } from '@clack/prompts'
import { S_CHECKBOX_SELECTED } from '@clack/prompts'
import type { Writable } from 'node:stream'
import colors from 'ansi-colors'
import { getColumns } from '@clack/core'
import { limitOptions } from '@clack/prompts'
import { runValidation } from '@clack/core'
import { settings } from '@clack/core'
import { stripVTControlCharacters } from 'node:util'
import { styleText } from 'node:util'
import { symbol } from '@clack/prompts'
import { toError } from '@bemoje/fn/toError'

const CARRIAGE_RETURN = 0x0d
const LINE_FEED = 0x0a
const SPACE = 0x20
const NUL = 0x00
const ESCAPE = 0x1b
const DELETE = 0x7f

// Has a terminal put the two marks around what is pasted into it, and stop
const BRACKETED_PASTE_ON = '\u001B[?2004h'
const BRACKETED_PASTE_OFF = '\u001B[?2004l'
const PASTE_START = '\u001B[200~'
const PASTE_END = '\u001B[201~'

type KeypressListener = (char: string, key: Key) => void

// Private to TypeScript in clack: its readline, and what reads a key and draws
type ClackInternals = {
  rl?: Interface
  onKeypress: (char: string, key: Key) => Promise<void>
  render: () => void
}

/**
 * The autocomplete multiselect prompt of `@clack/prompts`, as a class: what is typed narrows the options, space
 * (de)selects the one at the cursor, ctrl+a (de)selects every option shown, and enter with nothing selected
 * selects the one at the cursor, or every option shown when typing, and submits. The options may be a function,
 * called with the prompt as `this` each time what is typed changes, to find the options for it. A second key that
 * submits as enter does may be given, and the prompt tells which of the two did. Page up/down go through what was
 * typed before, as what is typed. What is typed is one line: a line break typed or pasted into it is a space, but
 * a return that nothing follows, which is enter. While open, it has the terminal mark what is pasted (bracketed
 * paste), and takes that as text, with no enter in it. While a validation is pending, only a key that cancels is
 * read: no listener of the input gets a key then. Ctrl+d on an empty line, and the end of the input, cancel it as
 * ctrl+c does.
 */
export class AutocompleteMultiselectPrompt<Value> extends AutocompletePrompt<Option<Value>> {
  protected readonly filter: (search: string, option: Option<Value>) => boolean
  protected readonly secondConfirm: AutocompleteMultiselectPromptOptions<Value>['secondConfirm']
  /** whether the prompt was submitted with the second key, not enter */
  confirmedWithSecond = false
  protected readonly history: string[]
  /** where in the earlier inputs what is typed is from: their number while it is not from there */
  protected historyIndex: number
  /** what was typed before going back to an earlier input */
  protected typedBeforeHistory = ''
  private readonly keypressListeners: KeypressListener[] = []
  // Hands a throw to who awaits the prompt; before it is open, throws it
  private fail = (error: unknown): void => {
    throw toError(error)
  }
  private readonly signal: AbortSignal | undefined
  // clack listens to a signal as long as that lives, and would close an ended
  // prompt again: it gets this one, which follows the given one while open
  private readonly openAbort: AbortController
  private stopFollowingSignal = (): void => {}
  private isClosed = false

  constructor(opts: AutocompleteMultiselectPromptOptions<Value>) {
    const filter =
      opts.filter ??
      ((search: string, opt: Option<Value>) => {
        return getFilteredOption(search, opt)
      })
    const openAbort = new AbortController()
    super({
      options: opts.options,
      multiple: true,
      filter,
      validate: () => {
        if (opts.required && this.selectedValues.length === 0) {
          return 'Please select at least one item'
        }
        if (opts.validate) {
          // It is a function or a Standard Schema: clack runs either
          return runValidation(opts.validate, this.selectedValues)
        }
        return
      },
      initialValue: opts.initialValues,
      initialUserInput: opts.initialUserInput,
      signal: openAbort.signal,
      input: opts.input,
      output: opts.output,
      render: renderAutocompleteMultiselect(opts),
    })
    this.filter = filter
    this.signal = opts.signal
    this.openAbort = openAbort
    this.secondConfirm = opts.secondConfirm
    this.history = opts.history ?? []
    this.historyIndex = this.history.length
    this.catchClackThrows()
    this.keepStateOnceClosed()
  }

  // Else what they throw reaches no one who awaits the prompt
  private catchClackThrows(): void {
    const clack = this as unknown as ClackInternals
    const { onKeypress, render } = clack
    clack.onKeypress = (char, key) => {
      return onKeypress(char, key).catch(this.fail)
    }
    clack.render = () => {
      if (!this.isClosed) {
        this.failOnThrow(render)
      }
    }
  }

  // clack sets it also after the end, as when a validation settles then
  private keepStateOnceClosed(): void {
    let state = this.state
    Object.defineProperty(this, 'state', {
      get: () => {
        return state
      },
      set: (next: typeof state) => {
        if (!this.isClosed) {
          state = next
        }
      },
    })
  }

  private failOnThrow(run: () => void): void {
    try {
      run()
    } catch (error) {
      this.fail(error)
    }
  }

  /** Types the earlier input `step` away from the one shown, or past the last, what was typed before them. */
  protected goThroughHistory(step: number): void {
    const index = Math.min(Math.max(this.historyIndex + step, 0), this.history.length)
    if (index === this.historyIndex) {
      return
    }
    if (this.historyIndex === this.history.length) {
      this.typedBeforeHistory = this.userInput
    }
    this.historyIndex = index
    this._clearUserInput()
    this._setUserInput(this.history[index] ?? this.typedBeforeHistory, true)
    this._cursor = this.userInput.length
    this.isNavigating = false
    this.refresh()
  }

  // A break would end the line it is typed into, and lose what is before it
  protected override _setUserInput(value: string | undefined, write?: boolean): void {
    super._setUserInput(value?.replaceAll(/\r\n|\r|\n/g, ' '), write)
  }

  /**
   * What is typed, with the cursor at its place in it. That of @clack/core marks the character at the place of the cursor
   * of the list of options: the first, after left arrow or home.
   */
  override get userInputWithCursor(): string {
    const text = this.userInput
    return !text || this._cursor >= text.length
      ? super.userInputWithCursor
      : `${text.slice(0, this._cursor)}${colors.inverse(text[this._cursor])}${text.slice(this._cursor + 1)}`
  }

  /** What enter submits: what is selected, else the option at the cursor while navigating, else every option shown. */
  valuesToConfirm(): Value[] {
    if (this.selectedValues.length > 0) {
      return this.selectedValues
    }
    if (this.isNavigating) {
      return this.focusedValue === undefined ? [] : [this.focusedValue]
    }
    return this.filteredOptions.map((option) => {
      return option.value
    })
  }

  /** Whether the second key submits now. */
  canConfirmWithSecond(): boolean {
    return !!this.secondConfirm && (this.secondConfirm.when?.(this.valuesToConfirm()) ?? true)
  }

  /**
   * Finds the options for what is typed anew, and draws the prompt again: for options that are found after the
   * function that gives them has returned, as by a search that runs in the background. The cursor stays at its
   * place in the list, so options found later go after those shown, to keep the one at the cursor there. Once the
   * prompt is closed, it does nothing.
   */
  refresh(): void {
    if (this.state === 'submit' || this.state === 'cancel') {
      return
    }
    this.failOnThrow(() => {
      const search = this.userInput
      this.filteredOptions = this.options.filter((option) => {
        return !search || this.filter(search, option)
      })
      this.focusedValue = this.filteredOptions[this.cursor]?.value
      ;(this as unknown as ClackInternals).render()
    })
  }

  /**
   * Shows the prompt: resolves to the values selected, or the cancel symbol, which the cancel check of this lib
   * tells. What is thrown while it is open, as by drawing it, closes it and rejects.
   */
  start(): Promise<Value[] | typeof CANCEL_SYMBOL> {
    this.addReturnKeypressListener()
    this.addCtrlAKeypressListener()
    this.addSecondConfirmKeypressListener()
    this.addHistoryKeypressListener()
    const stopFilteringInput = this.filterInput()
    const stopBracketedPaste = this.startBracketedPaste()
    return this.promptUntilThrow().finally(() => {
      stopBracketedPaste()
      stopFilteringInput()
      this.removeKeypressListeners()
    })
  }

  /** As that of @clack/core, but an abort of the signal does nothing once the prompt has ended. */
  override prompt(): Promise<
    Option<Value>['value'] | Option<Value>['value'][] | typeof CANCEL_SYMBOL | undefined
  > {
    this.followSignal()
    const answer = super.prompt()
    this.cancelWhenReadlineCloses()
    return answer
  }

  // It closes itself on ctrl+d on an empty line and at the end of the input,
  // and clack leaves the prompt open then
  private cancelWhenReadlineCloses(): void {
    ;(this as unknown as ClackInternals).rl?.once('close', () => {
      // Later: it closes on ctrl+c too, before clack reads that key and cancels
      process.nextTick(() => {
        if (!this.isClosed) {
          this.failOnThrow(() => {
            this.cancel()
          })
        }
      })
    })
  }

  private followSignal(): void {
    const { signal, openAbort } = this
    const abort = () => {
      openAbort.abort()
    }
    if (signal?.aborted) {
      abort()
    }
    signal?.addEventListener('abort', abort, { once: true })
    this.stopFollowingSignal = () => {
      signal?.removeEventListener('abort', abort)
    }
  }

  // Every end of the prompt comes here, and clack may come again after it
  protected override close(): void {
    if (this.isClosed) {
      return
    }
    this.isClosed = true
    this.stopFollowingSignal()
    super.close()
  }

  // clack leaves the prompt open on a throw
  private promptUntilThrow(): Promise<Value[] | typeof CANCEL_SYMBOL> {
    const answer = new Promise<Value[] | typeof CANCEL_SYMBOL>((resolve, reject) => {
      this.fail = reject
      ;(this.prompt() as Promise<Value[] | typeof CANCEL_SYMBOL>).then(resolve, reject)
    })
    return answer.catch((error: unknown) => {
      this.closeAfterThrow()
      throw toError(error)
    })
  }

  // As an abort closes it
  private closeAfterThrow(): void {
    this.state = 'cancel'
    this.close()
  }

  /** Listens to the keys of the input until the prompt closes. */
  protected addKeypressListener(listener: KeypressListener): void {
    const guarded: KeypressListener = (char, key) => {
      this.failOnThrow(() => {
        listener(char, key)
      })
    }
    this.input.on('keypress', guarded)
    this.keypressListeners.push(guarded)
  }

  // One left on the input would act on the keys of the next prompt on it
  private removeKeypressListeners(): void {
    this.keypressListeners.splice(0).forEach((listener) => {
      this.input.off('keypress', listener)
    })
  }

  private filterInput(): () => void {
    const spaceLineBreaks = createLineBreakSpacer()
    const { input } = this
    const { emit } = input
    input.emit = (event: string | symbol, ...args: unknown[]) => {
      // Held back from all: readline closes on ctrl+c and ctrl+d, and keeps
      // what is typed, to show it after an error
      if (event === 'keypress' && this.state === 'validating') {
        this.failOnThrow(() => {
          this.cancelOnCancelKey(args[0] as string | undefined, args[1] as Key)
        })
        return true
      }
      // What came is replaced before the keys are read from it: an input with
      // an encoding gives strings, which no listener can change for another
      return emit.call(input, event, ...(event === 'data' ? [spaceLineBreaks(args[0] as Buffer | string)] : args))
    }
    return () => {
      input.emit = emit
    }
  }

  // As clack cancels on a key, which it does not do while validating
  private cancelOnCancelKey(char: string | undefined, key: Key): void {
    const isCancelKey = [char, key.name, key.sequence].some((pressed) => {
      return pressed !== undefined && settings.aliases.get(pressed) === 'cancel'
    })
    if (isCancelKey) {
      this.cancel()
    }
  }

  private cancel(): void {
    this.state = 'cancel'
    this.emit('finalize')
    ;(this as unknown as ClackInternals).render()
    this.close()
  }

  private startBracketedPaste(): () => void {
    const turnOff = () => {
      this.output.write(BRACKETED_PASTE_OFF)
    }
    this.output.write(BRACKETED_PASTE_ON)
    // Also when the program ends while the prompt is open, as by an error
    process.once('exit', turnOff)
    return () => {
      process.off('exit', turnOff)
      turnOff()
    }
  }

  protected addCtrlAKeypressListener(): void {
    this.addKeypressListener((_, key) => {
      if (key.name === 'a' && key.ctrl) {
        const allSelected = this.filteredOptions.every((option) => {
          return this.selectedValues.includes(option.value)
        })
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

  protected addReturnKeypressListener(): void {
    this.addKeypressListener((_, key) => {
      if (key.name !== 'return') {
        return
      }
      this.confirmedWithSecond = 'secondConfirm' in key
      if (this.selectedValues.length === 0) {
        this.selectedValues = this.valuesToConfirm()
      }
    })
  }

  protected addHistoryKeypressListener(): void {
    this.addKeypressListener((_, key) => {
      if (key.name === 'pageup' || key.name === 'pagedown') {
        this.goThroughHistory(key.name === 'pageup' ? -1 : 1)
      }
    })
  }

  protected addSecondConfirmKeypressListener(): void {
    this.addKeypressListener((_, key) => {
      if (!key.ctrl || key.name !== this.secondConfirm?.key || !this.canConfirmWithSecond()) {
        return
      }
      // Selected now: the prompt reads any other key as the end of navigating,
      // which changes what enter selects
      this.selectedValues = this.valuesToConfirm()
      // Enter, marked as this key's, once the prompt has read this key
      const enter = { name: 'return', sequence: '\r', ctrl: false, meta: false, shift: false, secondConfirm: true }
      process.nextTick(() => {
        return this.input.emit('keypress', '\r', enter)
      })
    })
  }
}

// A line break is one space, but a return that ends what came, which is enter.
// In what is pasted, that return and every other key of one byte, as tab, is a
// space too
function createLineBreakSpacer(): (received: Buffer | string) => Buffer | string {
  let isPasting = false
  // As many as a paste mark has, also from what came before: a mark or a
  // line break may come in two parts
  let lastChars = ''
  const spaceText = (received: string) => {
    return received.replaceAll(/[\s\S]/g, (char, index: number) => {
      const byte = char.charCodeAt(0)
      const isEndOfBreak = byte === LINE_FEED && lastChars.endsWith('\r')
      lastChars = `${lastChars}${char}`.slice(-PASTE_START.length)
      isPasting = lastChars === PASTE_START || (isPasting && lastChars !== PASTE_END)
      const isEnter = byte === CARRIAGE_RETURN && index === received.length - 1
      const isLineBreak = byte === CARRIAGE_RETURN || byte === LINE_FEED
      if (isPasting ? !isControlByte(byte) : !isLineBreak || isEnter) {
        return char
      }
      // Not taken out: NUL is read as a key that types nothing
      return String.fromCharCode(isEndOfBreak ? NUL : SPACE)
    })
  }
  return (received) => {
    // latin1 has one character for each byte
    return typeof received === 'string'
      ? spaceText(received)
      : Buffer.from(spaceText(received.toString('latin1')), 'latin1')
  }
}

// Not escape, which a mark starts with
function isControlByte(byte: number): boolean {
  return (byte < SPACE && byte !== ESCAPE) || byte === DELETE
}

function getFilteredOption<T>(searchText: string, option: Option<T>): boolean {
  const label = (option.label ?? String(option.value)).toLowerCase()
  const hint = (option.hint ?? '').toLowerCase()
  const value = String(option.value).toLowerCase()
  const term = searchText.toLowerCase()

  return label.includes(term) || hint.includes(term) || value.includes(term)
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
        // The output the prompt writes to: protected to TypeScript
        const columns = getColumns((this as unknown as { output: Writable }).output)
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
          ...(this.canConfirmWithSecond()
            ? [
                `${styleText('magenta', `Ctrl + ${this.secondConfirm!.key.toUpperCase()}:`)} ${this.secondConfirm!.label}`,
              ]
            : []),
          ...(opts.history?.length ? [`${styleText('magenta', 'PgUp/PgDn:')} history`] : []),
        ]

        // No results message
        const noMatches =
          this.filteredOptions.length === 0 && userInput
            ? (
                opts.noMatches ??
                (() => {
                  return 'No matches'
                })
              )()
            : ''
        const noResults = noMatches ? [`${styleText(barStyle, S_BAR)}  ${styleText('yellow', noMatches)}`] : []

        const errorMessage =
          this.state === 'error' ? [`${styleText(barStyle, S_BAR)}  ${styleText('yellow', this.error)}`] : []

        // The lines above and below the options leave them the rows between
        const headerLines = [
          ...`${title}${styleText(barStyle, S_BAR)}`.split('\n'),
          `${styleText(barStyle, S_BAR)}  ${searchText}`,
          ...noResults,
          ...errorMessage,
        ]
        const footer = opts.footer?.()
        const footerLines = [
          ...(footer
            ? footer.split('\n').map((line) => {
                return `${styleText(barStyle, S_BAR)}  ${styleText('dim', line)}`
              })
            : []),
          ...joinInLines(instructions, ' | ', columns - 3).map((line) => {
            return `${styleText(barStyle, S_BAR)}  ${line}`
          }),
          styleText(barStyle, S_BAR_END),
        ]

        // Get limited options for display
        const displayOptions = limitOptions({
          cursor: this.cursor,
          options: this.filteredOptions,
          style: (option, active) => {
            return formatOptionDefault(option, this.selectedValues, { active })
          },
          maxItems: opts.maxItems,
          output: opts.output,
          rowPadding: headerLines.length + footerLines.length,
        })

        // Build the prompt display
        return [
          ...headerLines,
          ...displayOptions.map((option) => {
            return `${styleText(barStyle, S_BAR)}  ${option}`
          }),
          ...footerLines,
        ].join('\n')
      }
    }
  }
}

function formatOptionDefault<Value>(
  option: Option<Value>,
  selectedValues: readonly Value[],
  { active }: { active: boolean }
) {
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

// Lines of at most this many columns, as seen: a longer part has its own line
function joinInLines(parts: readonly string[], separator: string, width: number): string[] {
  const lines: string[] = []
  for (const part of parts) {
    const last = lines.at(-1)
    if (last !== undefined && stripVTControlCharacters(`${last}${separator}${part}`).length <= width) {
      lines[lines.length - 1] = `${last}${separator}${part}`
    } else {
      lines.push(part)
    }
  }
  return lines
}
