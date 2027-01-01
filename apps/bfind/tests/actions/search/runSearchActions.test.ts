import type { SearchActions } from '../../../src/actions/search/searchActions'
import { afterAll } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { forgetVariables } from '../../helpers/forgetVariables'
import { it } from 'vitest'
import { makeTempDir } from '../../helpers/makeTempDir'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { runSearchActions } from '../../../src/actions/search/runSearchActions'
import { stripVTControlCharacters } from 'node:util'
import { vi } from 'vitest'

/** What the actions did, in the order they did it. */
const done = vi.hoisted(() => {
  return { steps: [] as string[], isWindows: false }
})

// No clipboard, program or app in a test: what each would be given is looked at
vi.mock('clipboardy', () => {
  return {
    default: {
      write: async (text: string) => {
        return void done.steps.push(`copied: ${text}`)
      },
    },
  }
})
vi.mock('../../../src/actions/search/openFiles', () => {
  return {
    openFiles: (launch: string, fspaths: string[], places: ReadonlyMap<string, string>) => {
      const at = places.size ? ` at ${[...places.values()].join(', ')}` : ''
      return void done.steps.push(`opened with '${launch}': ${fspaths.join(', ')}${at}`)
    },
  }
})
vi.mock('@bemoje/os/isWindows', () => {
  return {
    isWindows: () => {
      return done.isWindows
    },
  }
})

forgetVariables()

describe(runSearchActions.name, () => {
  const print = vi.spyOn(console, 'log').mockImplementation((line: string) => {
    done.steps.push(`printed: ${stripVTControlCharacters(line)}`)
  })
  const tell = vi.spyOn(console, 'error').mockImplementation((line: string) => {
    done.steps.push(`told: ${stripVTControlCharacters(line)}`)
  })
  beforeEach(() => {
    done.steps = []
    done.isWindows = false
  })
  afterAll(() => {
    print.mockRestore()
    tell.mockRestore()
  })

  /** Does the actions with what was selected, whose paths were shown with the places given. */
  function run(actions: SearchActions, fspaths: string[], commandLine: string[], places: [string, string][] = []) {
    return runSearchActions(actions, { fspaths, commandLine, places: new Map(places) })
  }

  it('should do nothing without actions', async () => {
    await run({ pipe: false }, ['/a/b.ts'], ['-f', 'src'])
    expect(done.steps).toEqual([])
  })

  it('should print each path on a line of its own', async () => {
    await run({ pipe: true }, ['/a/b.ts', '/c d/e.ts'], ['-f', 'src'])
    expect(done.steps).toEqual(['printed: /a/b.ts', 'printed: /c d/e.ts'])
  })

  it('should copy the paths, a line each, and tell how many on stderr', async () => {
    await run({ clip: 'paths' }, ['/a/b.ts', '/c d/e.ts'], ['-f', 'src'])
    expect(done.steps).toEqual(['copied: /a/b.ts\n/c d/e.ts', 'told: Copied 2 paths to the clipboard.'])
  })

  it('should say one path as one', async () => {
    await run({ clip: 'paths' }, ['/a/b.ts'], ['-f', 'src'])
    expect(done.steps.at(-1)).toBe('told: Copied 1 path to the clipboard.')
  })

  it('should copy the command that searches for what was typed, and say it', async () => {
    await run({ clip: 'command' }, ['/a/b.ts'], ['--filepath', 'src', 'index.ts', '-t', 'useMemo'])
    const command = 'bfind --filepath src index.ts -t useMemo'
    expect(done.steps).toEqual([`copied: ${command}`, `told: Copied the command: ${command} to the clipboard.`])
  })

  it('should quote a word of the command that a shell would read otherwise, as a POSIX shell takes it', async () => {
    await run({ clip: 'command' }, [], ['-f', 'a|b', '*.ts', `it's`, 'C:/x-y_z@1%+=,.ts'])
    expect(done.steps[0]).toBe(`copied: bfind -f 'a|b' '*.ts' 'it'\\''s' C:/x-y_z@1%+=,.ts`)
  })

  it('should double a single quote in a quoted word on Windows', async () => {
    done.isWindows = true
    await run({ clip: 'command' }, [], ['-f', `it's`])
    expect(done.steps[0]).toBe(`copied: bfind -f 'it''s'`)
  })

  it('should quote it for the shell of the wrapper that runs bfind, whatever the platform', async () => {
    const root = makeTempDir('runSearchActions', { command: '' })
    vi.stubEnv('BFIND_COMMAND_FILE', `${root}/command`)
    vi.stubEnv('BFIND_SHELL', 'powershell')
    await run({ clip: 'command' }, [], ['-f', `it's`])
    vi.stubEnv('BFIND_SHELL', 'bash')
    done.isWindows = true
    await run({ clip: 'command' }, [], ['-f', `it's`])
    // Left over from a run that has ended
    await removeWhenFree(root)
    await run({ clip: 'command' }, [], ['-f', `it's`])
    vi.unstubAllEnvs()
    expect(
      done.steps.filter((step) => {
        return step.startsWith('copied')
      })
    ).toEqual([`copied: bfind -f 'it''s'`, `copied: bfind -f 'it'\\''s'`, `copied: bfind -f 'it''s'`])
  })

  it('should open the files with the launch command, or the app of the OS', async () => {
    await run({ open: 'code' }, ['/a/b.ts', '/c.ts'], ['-f', 'src'], [['/c.ts', '2:3']])
    await run({ open: '' }, ['/a/b.pdf'], ['-f', 'src'])
    expect(done.steps).toEqual([`opened with 'code': /a/b.ts, /c.ts at 2:3`, `opened with '': /a/b.pdf`])
  })

  it('should print and copy a path with its place after it, as it was shown, and one without a place alone', async () => {
    await run({ pipe: true, clip: 'paths' }, ['C:/a/b.ts', '/c.ts'], ['-f', 'src'], [['C:/a/b.ts', '250:15']])
    expect(done.steps).toEqual([
      'printed: C:/a/b.ts:250:15',
      'printed: /c.ts',
      'copied: C:/a/b.ts:250:15\n/c.ts',
      'told: Copied 2 paths to the clipboard.',
    ])
  })

  it('should print, then copy, then open', async () => {
    await run({ open: 'vim', clip: 'command', pipe: true }, ['/a.ts'], ['-f', 'src'])
    expect(done.steps).toEqual([
      'printed: /a.ts',
      'copied: bfind -f src',
      'told: Copied the command: bfind -f src to the clipboard.',
      `opened with 'vim': /a.ts`,
    ])
  })
})
