import { PassThrough } from 'node:stream'
import type * as Clack from '@clack/prompts'
import { autocomplete } from '@clack/prompts'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { promptRepo } from '../../../src/actions/open/promptRepo'
import { stripVTControlCharacters } from 'node:util'
import { vi } from 'vitest'

vi.mock('@clack/prompts', async (importOriginal) => {
  return { ...(await importOriginal<typeof Clack>()), autocomplete: vi.fn() }
})
const clack = await vi.importActual<typeof Clack>('@clack/prompts')

const ENTER = '\r'
const CTRL_C = '\x03'

/** Runs the real prompt of clack on streams of the test, in place of the terminal: keys go in, its screen comes out. */
function useRealPrompt() {
  const input = new PassThrough()
  const output = new PassThrough()
  let screen = ''
  output.on('data', (chunk) => {
    screen += chunk
  })
  vi.mocked(autocomplete).mockImplementation((options) => {
    return clack.autocomplete({ ...options, input, output })
  })
  return {
    press: (key: string) => {
      input.write(key)
    },
    screen: () => {
      return stripVTControlCharacters(screen)
    },
  }
}

/** What the prompt got, for these repos. */
async function promptOptions(dirpaths: string[], search?: string) {
  await promptRepo(dirpaths, search)
  return vi.mocked(autocomplete).mock.lastCall?.[0]
}

describe(promptRepo.name, () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('should list by name, with the path as the hint', async () => {
    expect((await promptOptions(['/a/bfind', '/b/mono']))?.options).toEqual([
      { value: '/a/bfind', label: 'bfind', hint: '/a/bfind' },
      { value: '/b/mono', label: 'mono', hint: '/b/mono' },
    ])
  })

  it('should show the paths of repos of the same name', async () => {
    expect((await promptOptions(['/a/mono', '/b/mono', '/b/other']))?.options).toEqual([
      { value: '/a/mono', label: 'mono (/a/mono)' },
      { value: '/b/mono', label: 'mono (/b/mono)' },
      { value: '/b/other', label: 'other', hint: '/b/other' },
    ])
  })

  it('should start with the search typed', async () => {
    expect((await promptOptions(['/a/mono'], 'mo'))?.initialUserInput).toBe('mo')
    expect((await promptOptions(['/a/mono']))?.initialUserInput).toBe('')
  })

  it('should narrow by the name alone, not by the path', async () => {
    const options = await promptOptions(['/work/mono'])
    const option = { value: '/work/mono', label: 'mono' }
    expect(options?.filter?.('ON', option)).toBe(true)
    expect(options?.filter?.('work', option)).toBe(false)
  })

  it('should give the directory chosen, and undefined when cancelled', async () => {
    const chosen = useRealPrompt()
    const picked = promptRepo(['/a/bfind', '/a/mono'], 'mon')
    chosen.press(ENTER)
    await expect(picked).resolves.toBe('/a/mono')

    const cancelled = useRealPrompt()
    const none = promptRepo(['/a/mono'])
    cancelled.press(CTRL_C)
    await expect(none).resolves.toBeUndefined()
  })

  it('should stay open, with what to do, for enter when no repo matches what is typed', async () => {
    const prompt = useRealPrompt()
    const settled = vi.fn()
    const picked = promptRepo(['/a/mono'], 'zzz').then(settled)
    prompt.press(ENTER)
    await vi.waitFor(() => {
      expect(prompt.screen()).toContain('Change the search to pick a repo, or leave with esc.')
    })
    expect(settled).not.toHaveBeenCalled()
    prompt.press(CTRL_C)
    await picked
    expect(settled).toHaveBeenCalledExactlyOnceWith(undefined)
  })
})
