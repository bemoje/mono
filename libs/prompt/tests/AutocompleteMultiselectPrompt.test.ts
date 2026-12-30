import { AutocompleteMultiselectPrompt } from '../src/AutocompleteMultiselectPrompt'
import type { AutocompleteMultiselectPromptOptions } from '../src/types/AutocompleteMultiselectPromptOptions'
import { PassThrough } from 'node:stream'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { isCancel } from '../src/isCancel'
import { it } from 'vitest'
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
  ctrlO: '\u000F',
  pageUp: '\u001B[5~',
  pageDown: '\u001B[6~',
}

const PASTE = { start: '\u001B[200~', end: '\u001B[201~', on: '\u001B[?2004h', off: '\u001B[?2004l' }

const FRUITS = [
  { value: 'apple' },
  { value: 'banana', hint: 'yellow' },
  { value: 'cherry', label: 'Red cherry' },
  { value: 'plum', disabled: true },
]

/** Starts the prompt on streams of its own: `press` types keys, `screen` is the frame it drew last. */
function start(opts: Partial<AutocompleteMultiselectPromptOptions<string>> = {}) {
  const input = new PassThrough()
  // Wide enough that no line is wrapped
  const output = Object.assign(new PassThrough(), { columns: 200 })
  let written = ''
  output.on('data', (chunk) => {
    written += chunk
  })
  const prompt = new AutocompleteMultiselectPrompt<string>({
    message: 'Fruits?',
    options: FRUITS,
    input: input as never,
    output: output as never,
    ...opts,
  })
  const answer = prompt.start()
  return {
    input,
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

  it('should turn bracketed paste off and remove its listeners when it fails', async () => {
    const { input, answer, written } = start({
      footer: () => {
        throw new Error('broken')
      },
    })
    await expect(answer).rejects.toThrow('broken')
    expect(written()).toContain(PASTE.off)
    // Left are those of the dependencies, which do not close then: the decoder
    // and the readline of node, and clack
    expect(input.listenerCount('data')).toBe(1)
    expect(input.listenerCount('keypress')).toBe(2)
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
    const { prompt, answer, press } = start()
    await press(KEY.ctrlC)
    await answer
    const { input } = prompt as unknown as { input: PassThrough }
    const received = Buffer.from('a\nb')
    input.emit('data', received)
    expect(String(received)).toBe('a\nb')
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
