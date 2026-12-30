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
  const prompt = new AutocompleteMultiselectPrompt<string>({
    message: 'Fruits?',
    options: FRUITS,
    input: input as never,
    output: output as never,
    ...opts,
  })
  const answer = prompt.start()
  return {
    prompt,
    answer,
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
