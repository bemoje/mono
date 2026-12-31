import { AutocompleteMultiselectPrompt } from '../src/AutocompleteMultiselectPrompt'
import type { AutocompleteMultiselectPromptOptions } from '../src/types/AutocompleteMultiselectPromptOptions'
import { PassThrough } from 'node:stream'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { isCancel } from '../src/isCancel'
import { it } from 'vitest'
import { settings } from '@clack/core'
import { stripVTControlCharacters } from 'node:util'

const KEY = {
  down: '\u001B[B',
  up: '\u001B[A',
  left: '\u001B[D',
  right: '\u001B[C',
  home: '\u001B[H',
  end: '\u001B[F',
  enter: '\r',
  tab: '\t',
  ctrlA: '\u0001',
  ctrlC: '\u0003',
  ctrlD: '\u0004',
  ctrlO: '\u000F',
  ctrlU: '\u0015',
  escape: '\u001B',
  pageUp: '\u001B[5~',
  pageDown: '\u001B[6~',
} as const

const PASTE = { start: '\u001B[200~', end: '\u001B[201~', on: '\u001B[?2004h', off: '\u001B[?2004l' } as const

const CURSOR = { hide: '\u001B[?25l', show: '\u001B[?25h' } as const

const FRUITS = [
  { value: 'apple' },
  { value: 'banana', hint: 'yellow' },
  { value: 'cherry', label: 'Red cherry' },
  { value: 'plum', disabled: true },
] as const

/** A PassThrough that is a terminal to the prompt: `isRaw` is the mode set last. */
function createTerminalInput() {
  const input = Object.assign(new PassThrough(), {
    isTTY: true,
    isRaw: false,
    setRawMode(isRaw: boolean) {
      input.isRaw = isRaw
    },
  })
  return input
}

/** Gives nothing the first time, and throws after that. */
function throwAfterFirstCall() {
  let calls = 0
  return () => {
    if (calls++ > 0) {
      throw new Error('broken')
    }
    return undefined
  }
}

function throwBroken(): never {
  throw new Error('broken')
}

/** A validation that is pending until `settle` or `fail` is called, for the value it was run for last. */
function createPendingValidation() {
  let settle: (issue?: string) => void = () => {}
  let fail: (error: Error) => void = () => {}
  let runCount = 0
  const validate: AutocompleteMultiselectPromptOptions<string>['validate'] = {
    '~standard': {
      version: 1,
      vendor: 'test',
      validate: () => {
        runCount++
        return new Promise((resolve, reject) => {
          settle = (issue) => {
            resolve(issue ? { issues: [{ message: issue }] } : { value: undefined })
          }
          fail = reject
        })
      },
    },
  }
  return {
    validate,
    runCount() {
      return runCount
    },
    settle(issue?: string) {
      settle(issue)
    },
    fail(error: Error) {
      fail(error)
    },
  }
}

type PendingValidation = ReturnType<typeof createPendingValidation>

const SETTLEMENTS: readonly [string, (pending: PendingValidation) => void][] = [
  [
    'passes',
    ({ settle }) => {
      settle()
    },
  ],
  [
    'gives an error text',
    ({ settle }) => {
      settle('No')
    },
  ],
  [
    'rejects',
    ({ fail }) => {
      fail(new Error('broken'))
    },
  ],
]

type Started = ReturnType<typeof start>

const THROWS: readonly [
  string,
  () => Partial<AutocompleteMultiselectPromptOptions<string>>,
  (open: Started) => unknown,
][] = [
  [
    'as it first draws',
    () => {
      return { footer: throwBroken }
    },
    () => {},
  ],
  [
    'as it draws after a key',
    () => {
      return { footer: throwAfterFirstCall() }
    },
    ({ press }) => {
      return press('a')
    },
  ],
  [
    'as it draws on resize',
    () => {
      return { footer: throwAfterFirstCall() }
    },
    ({ output }) => {
      return output.emit('resize')
    },
  ],
  [
    'as it draws on refresh',
    () => {
      return { footer: throwAfterFirstCall() }
    },
    ({ prompt }) => {
      return prompt.refresh()
    },
  ],
  [
    'in the options function on a key',
    () => {
      let isTyped = false
      return {
        options: function () {
          isTyped ||= !!this?.userInput
          return isTyped ? throwBroken() : [...FRUITS]
        },
        filter: () => {
          return true
        },
      }
    },
    ({ press }) => {
      return press('a')
    },
  ],
  [
    'in the filter on the input it starts with',
    () => {
      return { initialUserInput: 'a', filter: throwBroken }
    },
    () => {},
  ],
  [
    'in the filter on page up',
    () => {
      return {
        history: ['old'],
        filter: (search: string) => {
          return search === 'old' ? throwBroken() : true
        },
      }
    },
    ({ press }) => {
      return press(KEY.pageUp)
    },
  ],
  [
    'in the validation on enter',
    () => {
      return { validate: throwBroken }
    },
    ({ press }) => {
      return press(KEY.enter)
    },
  ],
  [
    'in a validation that rejects',
    () => {
      return {
        validate: {
          '~standard': {
            version: 1,
            vendor: 'test',
            validate: async () => {
              return throwBroken()
            },
          },
        },
      }
    },
    ({ press }) => {
      return press(KEY.enter)
    },
  ],
]

/** Starts the prompt on streams of its own: `press` types keys, `screen` is the frame it drew last. */
function start(opts: Partial<AutocompleteMultiselectPromptOptions<string>> = {}, input = createTerminalInput()) {
  // Wide enough that no line is wrapped
  const output = Object.assign(new PassThrough(), { columns: 200 })
  let written = ''
  output.on('data', (chunk) => {
    written += chunk
  })
  const prompt = new AutocompleteMultiselectPrompt<string>({
    message: 'Fruits?',
    options: [...FRUITS],
    input: input as never,
    output: output as never,
    ...opts,
  })
  const answer = prompt.start()
  return {
    input,
    output,
    prompt,
    answer,
    written() {
      return written
    },
    async press(...keys: string[]) {
      for (const key of keys) {
        input.write(key)
        await new Promise((resolve) => {
          return setTimeout(resolve, 5)
        })
      }
    },
    screen() {
      return stripVTControlCharacters((prompt as unknown as { _prevFrame: string })._prevFrame)
    },
  }
}

describe(AutocompleteMultiselectPrompt.name, () => {
  it('should show every option, the placeholder, and what enter does', async () => {
    const { press, screen } = start({ placeholder: 'Type to search...' })
    await press('')
    expect(screen()).toContain('Type to search...')
    expect(screen()).toContain('apple')
    expect(screen()).toContain('banana yellow')
    expect(screen()).toContain('Red cherry')
    expect(screen()).toContain('plum')
    expect(screen()).toContain('Enter: select all and confirm')
    await press(KEY.ctrlC)
  })

  it('should narrow the options to what is typed, by label, hint and value, and select all of them on enter', async () => {
    const { answer, press, screen } = start()
    await press('yel')
    expect(screen()).toContain('banana')
    expect(screen()).not.toContain('apple')
    await press(KEY.enter)
    expect(await answer).toEqual(['banana'])
    expect(screen()).toContain('1 items selected')
  })

  it('should select the option at the cursor on enter while navigating', async () => {
    const { answer, press, screen } = start()
    await press(KEY.down)
    expect(screen()).toContain('Enter: select and confirm')
    await press(KEY.enter)
    expect(await answer).toEqual(['banana'])
  })

  it('should submit what is selected on enter', async () => {
    const { answer, press, screen } = start()
    await press(KEY.down, KEY.tab, KEY.down, KEY.tab)
    expect(screen()).toContain('Enter: confirm')
    await press(KEY.enter)
    expect(await answer).toEqual(['banana', 'cherry'])
  })

  it('should select every option shown with ctrl+a, and deselect all with it when all are', async () => {
    const { answer, press } = start({ options: FRUITS.slice(0, 3) })
    await press(KEY.down, KEY.tab, KEY.ctrlA)
    await press(KEY.ctrlA, KEY.down, KEY.tab, KEY.enter)
    expect(await answer).toEqual(['cherry'])
  })

  it('should say when nothing matches, and refuse to submit nothing when required', async () => {
    const { prompt, press, screen } = start({ required: true })
    await press('kiwi')
    expect(screen()).toContain('No matches')
    await press(KEY.down, KEY.enter)
    expect(prompt.state).toBe('error')
    expect(screen()).toContain('Please select at least one item')
    await press(KEY.ctrlC)
  })

  it('should run the validation it is given', async () => {
    const { answer, press, screen } = start({
      validate: (values) => {
        return values?.includes('apple') ? 'No apples' : undefined
      },
    })
    await press(KEY.down, KEY.up, KEY.tab, KEY.enter)
    expect(screen()).toContain('No apples')
    await press(KEY.tab, KEY.down, KEY.tab, KEY.enter)
    expect(await answer).toEqual(['banana'])
  })

  it('should type a line break of what is pasted as a space, and submit on the enter after it', async () => {
    const { prompt, answer, press } = start()
    await press('red\rcherry\nplum')
    expect(prompt.userInput).toBe('red cherry plum')
    expect(prompt.state).toBe('active')
    await press(KEY.ctrlC)
    expect(isCancel(await answer)).toBe(true)
  })

  it('should submit on a return that ends what came at once', async () => {
    const { answer, press } = start()
    await press('yel\r')
    expect(await answer).toEqual(['banana'])
  })

  it('should keep the whole of a text of more lines that is typed already, as one line', async () => {
    const { prompt, press } = start({ initialUserInput: 'red\r\ncherry\nplum' })
    await press('s')
    expect(prompt.userInput).toBe('red cherry plums')
    await press(KEY.ctrlC)
  })

  it('should type an earlier input of more lines as one line', async () => {
    const { prompt, press } = start({ history: ['red\ncherry'] })
    await press(KEY.pageUp, 's')
    expect(prompt.userInput).toBe('red cherrys')
    await press(KEY.ctrlC)
  })

  it('should type a return and line feed as one space, also when what came ends between them', async () => {
    const { prompt, press } = start()
    await press('red\r\ncherry\n\nplum')
    expect(prompt.userInput).toBe('red cherry  plum')
    await press(KEY.ctrlC)
  })

  it('should take what is pasted between the marks as text: no line break or tab in it is a key', async () => {
    const { prompt, answer, press } = start()
    await press(`${PASTE.start}red\r`, '\ncherry\r', `plum\t\u0003\u007F!\r${PASTE.end}`)
    expect(prompt.userInput).toBe('red cherry plum   ! ')
    expect(prompt.selectedValues).toEqual([])
    expect(prompt.state).toBe('active')
    await press(KEY.ctrlC)
    expect(isCancel(await answer)).toBe(true)
  })

  it('should know the marks of a paste that come in parts, and take enter as enter after it', async () => {
    const { prompt, answer, press } = start()
    await press('\u001B[20', '0~yel\r', '\u001B[2', '01~')
    expect(prompt.userInput).toBe('yel ')
    await press(KEY.ctrlC)
    await answer
    const next = start()
    await next.press(`${PASTE.start}yel${PASTE.end}`, KEY.enter)
    expect(await next.answer).toEqual(['banana'])
  })

  it.each([
    ['submit', KEY.enter],
    ['cancel', KEY.ctrlC],
  ])('should turn bracketed paste on, and off on %s', async (_, key) => {
    const exitListeners = process.listenerCount('exit')
    const { answer, press, written } = start()
    expect(written()).toContain(PASTE.on)
    expect(written()).not.toContain(PASTE.off)
    await press(key)
    await answer
    expect(written()).toContain(PASTE.off)
    expect(process.listenerCount('exit')).toBe(exitListeners)
  })

  it('should turn bracketed paste off when the program ends while it is open', async () => {
    const before = process.listeners('exit')
    const { press, written } = start()
    const added = process.listeners('exit').filter((listener) => {
      return !before.includes(listener)
    })
    expect(added).toHaveLength(1)
    added[0](0)
    expect(written()).toContain(PASTE.off)
    await press(KEY.ctrlC)
  })

  describe('a throw while it is open', () => {
    it.each(THROWS)('should close it and reject, when %s', async (_, opts, act) => {
      const exitListeners = process.listenerCount('exit')
      const open = start(opts())
      const rejected = expect(open.answer).rejects.toThrow('broken')
      await act(open)
      await rejected
      const written = open.written()
      expect(written).toContain(PASTE.off)
      expect(written.lastIndexOf(CURSOR.show)).toBeGreaterThanOrEqual(written.lastIndexOf(CURSOR.hide))
      expect(open.input.isRaw).toBe(false)
      // Left is the key decoder of node, which stays after any prompt
      expect(open.input.listenerCount('data')).toBe(1)
      expect(open.input.listenerCount('keypress')).toBe(0)
      expect(open.output.listenerCount('resize')).toBe(0)
      expect(process.listenerCount('exit')).toBe(exitListeners)
    })

    it('should do nothing more when its signal is aborted after it', async () => {
      const controller = new AbortController()
      const { answer, written } = start({ signal: controller.signal, footer: throwBroken })
      await expect(answer).rejects.toThrow('broken')
      const before = written()
      controller.abort()
      expect(written()).toBe(before)
    })
  })

  describe('an abort of its signal', () => {
    it.each([
      ['submit', KEY.enter, 'submit'],
      ['cancel', KEY.ctrlC, 'cancel'],
    ])('should write and change nothing after %s', async (_, key, state) => {
      const controller = new AbortController()
      const { input, prompt, answer, press, written } = start({ signal: controller.signal })
      await press(key)
      await answer
      const before = written()
      input.isRaw = true
      controller.abort()
      expect(written()).toBe(before)
      expect(input.isRaw).toBe(true)
      expect(prompt.state).toBe(state)
    })

    it('should leave a later prompt on the same input open', async () => {
      const input = createTerminalInput()
      const controller = new AbortController()
      const first = start({ signal: controller.signal }, input)
      await first.press(KEY.enter)
      await first.answer
      const next = start({}, input)
      const before = first.written()
      controller.abort()
      expect(first.written()).toBe(before)
      expect(input.isRaw).toBe(true)
      await next.press(KEY.enter)
      expect(await next.answer).toEqual(['apple', 'banana', 'cherry', 'plum'])
    })

    it('should do nothing as the prompt submits', async () => {
      const controller = new AbortController()
      const { prompt, answer, press } = start({ signal: controller.signal })
      prompt.on('submit', () => {
        controller.abort()
      })
      await press(KEY.enter)
      await answer
      expect(prompt.state).toBe('submit')
    })

    it.each([
      ['open', [], {}],
      [
        'showing an error',
        [KEY.enter],
        {
          validate: () => {
            return 'No'
          },
        },
      ],
    ])('should cancel it while it is %s', async (_, keys, opts) => {
      const controller = new AbortController()
      const { input, answer, press, written } = start({ signal: controller.signal, ...opts })
      await press(...keys)
      controller.abort()
      expect(isCancel(await answer)).toBe(true)
      expect(input.isRaw).toBe(false)
      expect(written()).toContain(PASTE.off)
    })

    it('should cancel it as it starts when aborted before', async () => {
      const { input, answer } = start({ signal: AbortSignal.abort() })
      expect(isCancel(await answer)).toBe(true)
      expect(input.isRaw).toBe(false)
    })
  })

  describe('a validation that settles', () => {
    it('should be taken while it is open', async () => {
      const pending = createPendingValidation()
      const { prompt, answer, press, screen } = start({ validate: pending.validate })
      await press(KEY.enter)
      expect(prompt.state).toBe('validating')
      pending.settle('No fruit')
      await press('')
      expect(prompt.state).toBe('error')
      expect(screen()).toContain('No fruit')
      await press(KEY.enter)
      pending.settle()
      expect(await answer).toEqual(['apple', 'banana', 'cherry', 'plum'])
      expect(prompt.state).toBe('submit')
    })

    it.each(SETTLEMENTS)('should change nothing after an abort, when it %s', async (_, settle) => {
      const controller = new AbortController()
      const pending = createPendingValidation()
      const { input, prompt, answer, press, written } = start({
        signal: controller.signal,
        validate: pending.validate,
      })
      await press(KEY.enter)
      controller.abort()
      expect(isCancel(await answer)).toBe(true)
      const before = written()
      input.isRaw = true
      settle(pending)
      await press('')
      expect(prompt.state).toBe('cancel')
      expect(written()).toBe(before)
      expect(input.isRaw).toBe(true)
    })

    it.each(SETTLEMENTS)('should change nothing after a throw, when it %s', async (_, settle) => {
      const pending = createPendingValidation()
      const { input, output, prompt, answer, press, written } = start({
        footer: throwAfterFirstCall(),
        validate: pending.validate,
      })
      const rejected = expect(answer).rejects.toThrow('broken')
      await press(KEY.enter)
      output.emit('resize')
      await rejected
      const before = written()
      input.isRaw = true
      settle(pending)
      await press('')
      expect(prompt.state).toBe('cancel')
      expect(written()).toBe(before)
      expect(input.isRaw).toBe(true)
    })

    it('should change nothing when it settles at once and drawing it as pending throws', async () => {
      const { prompt, answer, press, written } = start({
        footer: throwAfterFirstCall(),
        validate: {
          '~standard': {
            version: 1,
            vendor: 'test',
            validate: async () => {
              return { value: undefined }
            },
          },
        },
      })
      const rejected = expect(answer).rejects.toThrow('broken')
      await press(KEY.enter)
      await rejected
      expect(prompt.state).toBe('cancel')
      expect(written().endsWith(PASTE.off)).toBe(true)
    })

    it('should change nothing when it has aborted the prompt itself', async () => {
      const controller = new AbortController()
      const { prompt, answer, press, written } = start({
        signal: controller.signal,
        validate: () => {
          controller.abort()
          return undefined
        },
      })
      await press(KEY.enter)
      expect(isCancel(await answer)).toBe(true)
      expect(prompt.state).toBe('cancel')
      expect(written().endsWith(PASTE.off)).toBe(true)
    })
  })

  describe('a key while a validation is pending', () => {
    async function startPending(opts: Partial<AutocompleteMultiselectPromptOptions<string>> = {}) {
      const pending = createPendingValidation()
      const open = start({ validate: pending.validate, ...opts })
      await open.press('a', KEY.enter)
      return { ...open, pending }
    }

    describe.each([
      ['ctrl+c', KEY.ctrlC],
      ['escape', KEY.escape],
    ])('%s', (_, key) => {
      it.each(SETTLEMENTS)('should cancel it at once, and change nothing when it %s', async (_, settle) => {
        const exitListeners = process.listenerCount('exit')
        const { input, output, prompt, answer, press, written, screen, pending } = await startPending()
        await press(key)
        expect(isCancel(await answer)).toBe(true)
        expect(prompt.state).toBe('cancel')
        expect(screen()).toBe('│\n■  Fruits?\n│  a')
        expect(input.isRaw).toBe(false)
        expect(input.isPaused()).toBe(true)
        expect(written().endsWith(`${CURSOR.show}${PASTE.off}`)).toBe(true)
        expect(input.listenerCount('keypress')).toBe(0)
        expect(output.listenerCount('resize')).toBe(0)
        expect(process.listenerCount('exit')).toBe(exitListeners)
        const before = written()
        input.isRaw = true
        settle(pending)
        await press('')
        expect(prompt.state).toBe('cancel')
        expect(written()).toBe(before)
        expect(input.isRaw).toBe(true)
      })
    })

    it('should cancel it on a key that is set to cancel', async () => {
      settings.aliases.set('q', 'cancel')
      try {
        const pending = createPendingValidation()
        const { answer, press } = start({ validate: pending.validate })
        await press(KEY.enter, 'q')
        expect(isCancel(await answer)).toBe(true)
      } finally {
        settings.aliases.delete('q')
      }
    })

    it('should reject when drawing it as cancelled throws', async () => {
      const pending = createPendingValidation()
      let isBroken = false
      const { prompt, answer, press } = start({ validate: pending.validate })
      const rejected = expect(answer).rejects.toThrow('broken')
      await press(KEY.enter)
      prompt.on('finalize', () => {
        isBroken = true
        throwBroken()
      })
      await press(KEY.ctrlC)
      await rejected
      expect(isBroken).toBe(true)
    })

    it.each([
      ['enter', KEY.enter],
      ['typing', 'x'],
      ['space', ' '],
      ['tab', KEY.tab],
      ['ctrl+a', KEY.ctrlA],
      ['ctrl+d', KEY.ctrlD],
      ['ctrl+u', KEY.ctrlU],
      ['the second key', KEY.ctrlO],
      ['up', KEY.up],
      ['down', KEY.down],
      ['left', KEY.left],
      ['page up', KEY.pageUp],
      ['page down', KEY.pageDown],
      ['a paste', `${PASTE.start}x\u0003\u001B${PASTE.end}`],
    ])('should do nothing on %s', async (_, key) => {
      const { input, prompt, answer, press, written, pending } = await startPending({
        history: ['old'],
        secondConfirm: { key: 'o', label: 'open' },
      })
      const before = written()
      const selected = prompt.selectedValues
      await press(key)
      expect(prompt.state).toBe('validating')
      expect(prompt.userInput).toBe('a')
      expect(prompt.selectedValues).toEqual(selected)
      expect(written()).toBe(before)
      expect(input.isRaw).toBe(true)
      expect(input.isPaused()).toBe(false)
      pending.settle('No')
      await press('', 'p')
      expect(prompt.userInput).toBe('ap')
      await press(KEY.enter)
      pending.settle()
      expect(await answer).toEqual(selected)
      expect(prompt.confirmedWithSecond).toBe(false)
      expect(pending.runCount()).toBe(2)
    })
  })

  it.each([
    [
      'ctrl+d on an empty line',
      (input: PassThrough) => {
        input.write(KEY.ctrlD)
      },
    ],
    [
      'the end of the input',
      (input: PassThrough) => {
        input.end()
      },
    ],
  ])('should cancel on %s', async (_, endInput) => {
    const exitListeners = process.listenerCount('exit')
    const { input, output, prompt, answer, written, screen } = start()
    endInput(input)
    // Not by press: a write after the end destroys the stream
    await new Promise((resolve) => {
      return setTimeout(resolve, 5)
    })
    expect(prompt.state).toBe('cancel')
    expect(isCancel(await answer)).toBe(true)
    expect(screen()).toBe('│\n■  Fruits?\n│  ')
    expect(input.isRaw).toBe(false)
    expect(input.isPaused()).toBe(true)
    expect(written().endsWith(`${CURSOR.show}${PASTE.off}`)).toBe(true)
    expect(input.listenerCount('keypress')).toBe(0)
    expect(output.listenerCount('resize')).toBe(0)
    expect(process.listenerCount('exit')).toBe(exitListeners)
  })

  it('should throw from refresh what throws before it is open', () => {
    const prompt = new AutocompleteMultiselectPrompt<string>({
      message: 'Fruits?',
      options: [...FRUITS],
      output: new PassThrough() as never,
      footer: throwBroken,
    })
    expect(() => {
      prompt.refresh()
    }).toThrow('broken')
  })

  it('should close, once, without having been opened', () => {
    class Closable extends AutocompleteMultiselectPrompt<string> {
      override close(): void {
        super.close()
      }
    }
    const output = new PassThrough()
    const prompt = new Closable({ message: 'Fruits?', options: [...FRUITS], output: output as never })
    prompt.close()
    const written = String(output.read())
    prompt.close()
    expect(written).toBe('\n')
    expect(output.read()).toBeNull()
  })

  it('should remove every listener it added to its input once closed, and no other', async () => {
    const input = new PassThrough()
    const own = () => {}
    input.on('keypress', own)
    for (const close of [KEY.enter, KEY.ctrlC]) {
      const { answer, press } = start({ input: input as never })
      input.write(close)
      await press()
      await answer
      expect(input.listeners('keypress')).toEqual([own])
    }
    const controller = new AbortController()
    const { answer } = start({ input: input as never, signal: controller.signal })
    controller.abort()
    await answer
    expect(input.listeners('keypress')).toEqual([own])
  })

  it('should not be submitted by the second key of a prompt closed before it', async () => {
    const input = new PassThrough()
    const first = start({ input: input as never, secondConfirm: { key: 'o', label: 'open' } })
    input.write(KEY.ctrlC)
    await first.answer
    const next = start({ input: input as never })
    input.write(KEY.ctrlO)
    await next.press('')
    expect(next.prompt.state).toBe('active')
    input.write(KEY.ctrlC)
    await next.answer
  })

  it('should leave what its input gets as it is once closed', async () => {
    const { input, answer, press } = start()
    await press(KEY.ctrlC)
    await answer
    const received: string[] = []
    input.on('data', (chunk) => {
      received.push(String(chunk))
    })
    input.emit('data', Buffer.from('a\nb'))
    expect(received).toEqual(['a\nb'])
  })

  it.each([
    ['buffers', undefined],
    ['strings', 'utf8'],
  ] as const)('should read an input that gives %s the same', async (_, encoding) => {
    const input = createTerminalInput()
    if (encoding) {
      input.setEncoding(encoding)
    }
    const received: unknown[] = []
    const { prompt, answer, press } = start({}, input)
    input.on('data', (chunk) => {
      received.push(chunk)
    })
    await press('rød\r\ncherry\n', `${PASTE.start}plum\t\r${PASTE.end}`)
    expect(prompt.userInput).toBe('rød cherry plum  ')
    expect(received.map(String).join('')).toBe(`rød \0cherry ${PASTE.start}plum  ${PASTE.end}`)
    expect(typeof received[0]).toBe(encoding ? 'string' : 'object')
    await press(KEY.ctrlC)
    expect(isCancel(await answer)).toBe(true)
  })

  it('should take options from a function and a filter of its own', async () => {
    const { answer, press } = start({
      options: () => {
        return [{ value: 'found' }]
      },
      filter: () => {
        return true
      },
    })
    await press('x', KEY.enter)
    expect(await answer).toEqual(['found'])
  })

  it('should show the cursor where it is in what is typed, as it moves, and type there', async () => {
    const { prompt, press } = start()
    const typed = () => {
      return prompt.userInputWithCursor
    }
    await press('abcd')
    expect(typed()).toBe('abcd█')
    await press(KEY.left)
    expect(typed()).toBe(`abc${colors.inverse('d')}`)
    await press(KEY.left, 'x')
    expect(prompt.userInput).toBe('abxcd')
    expect(typed()).toBe(`abx${colors.inverse('c')}d`)
    await press(KEY.home)
    expect(typed()).toBe(`${colors.inverse('a')}bxcd`)
    await press(KEY.right)
    expect(typed()).toBe(`a${colors.inverse('b')}xcd`)
    await press(KEY.end)
    expect(typed()).toBe('abxcd█')
    await press(KEY.ctrlC)
  })

  it('should start with the input it is given typed', async () => {
    const { answer, press } = start({ initialUserInput: 'yel' })
    await press(KEY.enter)
    expect(await answer).toEqual(['banana'])
  })

  it('should show the options found after they were asked for, on refresh, and not once it is closed', async () => {
    const found = [{ value: 'first' }]
    const { answer, prompt, press, screen } = start({
      options: () => {
        return found
      },
      filter: () => {
        return true
      },
    })
    await press('x')
    found.push({ value: 'later' })
    expect(screen()).not.toContain('later')
    prompt.refresh()
    expect(screen()).toContain('later')
    await press(KEY.down, KEY.enter)
    expect(await answer).toEqual(['later'])
    found.push({ value: 'after' })
    prompt.refresh()
    expect(screen()).not.toContain('after')
  })

  it('should apply its filter on refresh to what is typed', async () => {
    const { prompt, press, screen } = start()
    await press('yel')
    prompt.refresh()
    expect(screen()).toContain('banana')
    expect(screen()).not.toContain('apple')
    await press(KEY.ctrlC)
  })

  it('should show the footer under the options, when it gives a line', async () => {
    const shown: { footer?: string } = {}
    const { press, screen } = start({
      footer: () => {
        return shown.footer
      },
    })
    await press('a')
    expect(screen()).not.toContain('matches')
    shown.footer = '3 matches'
    await press('p')
    expect(screen()).toMatch(/apple\n.*3 matches\n.*navigate/)
    shown.footer = '3 matches\n.ts 2'
    await press('p')
    expect(screen()).toMatch(/3 matches\n. {2}\.ts 2\n.*navigate/)
    await press(KEY.ctrlC)
  })

  it('should submit with the key of secondConfirm, as enter does, and tell it was that key', async () => {
    const secondConfirm = {
      key: 'o',
      label: 'open',
      when: (values: string[]) => {
        return values.length === 1
      },
    }
    const { answer, prompt, press, screen } = start({ secondConfirm })
    await press(KEY.ctrlO)
    expect(screen()).not.toContain('Ctrl + O: open')
    expect(prompt.state).toBe('active')
    await press(KEY.down)
    expect(screen()).toContain('Ctrl + O: open')
    await press(KEY.ctrlO)
    expect(await answer).toEqual(['banana'])
    expect(prompt.confirmedWithSecond).toBe(true)
  })

  it('should tell it was not the key of secondConfirm on enter', async () => {
    const { answer, prompt, press } = start({ secondConfirm: { key: 'o', label: 'open' } })
    await press(KEY.down, KEY.enter)
    expect(await answer).toEqual(['banana'])
    expect(prompt.confirmedWithSecond).toBe(false)
  })

  it('should type the history with page up/down, and what was typed past the last', async () => {
    const { answer, press, screen } = start({ history: ['yel', 'che'] })
    await press('ap', KEY.pageUp)
    expect(screen()).toContain('Red cherry')
    expect(screen()).not.toContain('apple')
    expect(screen()).toContain('PgUp/PgDn: history')
    await press(KEY.pageUp, KEY.pageUp)
    expect(screen()).toContain('banana')
    await press(KEY.pageDown, KEY.pageDown)
    expect(screen()).toContain('apple')
    await press(KEY.pageUp, KEY.pageUp, KEY.enter)
    expect(await answer).toEqual(['banana'])
  })

  it('should say what noMatches gives when nothing matches, and nothing when it gives nothing', async () => {
    const said: { noMatches?: string } = { noMatches: 'Nothing here' }
    const { press, screen } = start({
      noMatches: () => {
        return said.noMatches
      },
    })
    await press('kiwi')
    expect(screen()).toContain('Nothing here')
    said.noMatches = undefined
    await press('s')
    expect(screen()).not.toContain('Nothing here')
    expect(screen()).not.toContain('No matches')
    await press(KEY.ctrlC)
  })

  it('should resolve to the cancel symbol on ctrl+c, and show what was typed struck out', async () => {
    const { answer, press, screen } = start()
    await press('ap', KEY.ctrlC)
    expect(isCancel(await answer)).toBe(true)
    expect(screen()).toContain('ap')
  })
})
