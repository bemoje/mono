import type { SearchAction } from '../../../../src/actions/search/prompt/SearchAction'
import { afterAll } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { makeTempDir } from '../../../helpers/makeTempDir'
import { runSearchActions } from '../../../../src/actions/search/prompt/runSearchActions'
import { stripVTControlCharacters } from 'node:util'
import { vi } from 'vitest'

/** What the actions did, in the order they did it. */
const done = vi.hoisted(() => {
  return { steps: [] as string[], isWindows: false }
})

// No clipboard, editor or app in a test: what each would be given is looked at
vi.mock('clipboardy', () => {
  return {
    default: {
      write: async (text: string) => {
        return void done.steps.push(`copied: ${text}`)
      },
    },
  }
})
vi.mock('../../../../src/actions/search/prompt/openInEditor', () => {
  return {
    openInEditor: async (fspaths: string[], places: ReadonlyMap<string, string>) => {
      const at = places.size ? ` at ${[...places.values()].join(', ')}` : ''
      return void done.steps.push(`in editor: ${fspaths.join(', ')}${at}`)
    },
  }
})
vi.mock('../../../../src/actions/search/prompt/openWithDefaultApp', () => {
  return {
    openWithDefaultApp: async (fspaths: string[]) => {
      return void done.steps.push(`with app: ${fspaths.join(', ')}`)
    },
  }
})
vi.mock('../../../../src/actions/presets/savePreset', () => {
  return {
    savePreset: async (commandLine: string[]) => {
      return void done.steps.push(`saved: ${commandLine.join(' ')}`)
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

describe(runSearchActions.name, () => {
  const print = vi.spyOn(console, 'log').mockImplementation((line: string) => {
    done.steps.push(`printed: ${stripVTControlCharacters(line)}`)
  })
  beforeEach(() => {
    done.steps = []
    done.isWindows = false
  })
  afterAll(() => {
    return print.mockRestore()
  })

  /** Does the actions with what was selected, whose paths were shown with the places given. */
  function run(
    actions: SearchAction[],
    fspaths: string[],
    commandLine: string[],
    places: [string, string][] = []
  ) {
    return runSearchActions(actions, { fspaths, commandLine, places: new Map(places) })
  }

  it('should do nothing without actions', async () => {
    await run([], ['/a/b.ts'], ['-f', 'src'])
    expect(done.steps).toEqual([])
  })

  it('should print each path on a line of its own', async () => {
    await run(['print'], ['/a/b.ts', '/c d/e.ts'], ['-f', 'src'])
    expect(done.steps).toEqual(['printed: /a/b.ts', 'printed: /c d/e.ts'])
  })

  it('should copy the paths, a line each, and say how many', async () => {
    await run(['copyPaths'], ['/a/b.ts', '/c d/e.ts'], ['-f', 'src'])
    expect(done.steps).toEqual(['copied: /a/b.ts\n/c d/e.ts', 'printed: Copied 2 paths to the clipboard.'])
  })

  it('should say one path as one', async () => {
    await run(['copyPaths'], ['/a/b.ts'], ['-f', 'src'])
    expect(done.steps.at(-1)).toBe('printed: Copied 1 path to the clipboard.')
  })

  it('should copy the command that searches for what was typed, and say it', async () => {
    await run(['copyCommand'], ['/a/b.ts'], ['docs', '-f', 'src', 'index.ts', '-t', 'useMemo'])
    const command = 'bfind docs -f src index.ts -t useMemo'
    expect(done.steps).toEqual([`copied: ${command}`, `printed: Copied the command: ${command} to the clipboard.`])
  })

  it('should quote a word of the command that a shell would read otherwise, as a POSIX shell takes it', async () => {
    await run(['copyCommand'], [], ['-f', 'a|b', '*.ts', `it's`, 'C:/x-y_z@1%+=,.ts'])
    expect(done.steps[0]).toBe(`copied: bfind -f 'a|b' '*.ts' 'it'\\''s' C:/x-y_z@1%+=,.ts`)
  })

  it('should double a single quote in a quoted word on Windows', async () => {
    done.isWindows = true
    await run(['copyCommand'], [], ['-f', `it's`])
    expect(done.steps[0]).toBe(`copied: bfind -f 'it''s'`)
  })

  it('should quote it for the shell of the wrapper that runs bfind, whatever the platform', async () => {
    const root = makeTempDir('runSearchActions', { command: '' })
    vi.stubEnv('BFIND_COMMAND_FILE', `${root}/command`)
    vi.stubEnv('BFIND_SHELL', 'powershell')
    await run(['copyCommand'], [], ['-f', `it's`])
    vi.stubEnv('BFIND_SHELL', 'bash')
    done.isWindows = true
    await run(['copyCommand'], [], ['-f', `it's`])
    // Left over from a run that has ended
    fs.removeSync(root)
    await run(['copyCommand'], [], ['-f', `it's`])
    vi.unstubAllEnvs()
    expect(
      done.steps.filter((step) => {
        return step.startsWith('copied')
      })
    ).toEqual([`copied: bfind -f 'it''s'`, `copied: bfind -f 'it'\\''s'`, `copied: bfind -f 'it''s'`])
  })

  it('should open the files in the editor, and with the app of their type', async () => {
    await run(['openInEditor'], ['/a/b.ts', '/c.ts'], ['-f', 'src'])
    await run(['openWithDefaultApp'], ['/a/b.pdf'], ['-f', 'src'])
    expect(done.steps).toEqual(['in editor: /a/b.ts, /c.ts', 'with app: /a/b.pdf'])
  })

  it('should print and copy a path with its place after it, as it was shown, and one without a place alone', async () => {
    await run(['print', 'copyPaths'], ['C:/a/b.ts', '/c.ts'], ['-f', 'src'], [['C:/a/b.ts', '250:15']])
    expect(done.steps).toEqual([
      'printed: C:/a/b.ts:250:15',
      'printed: /c.ts',
      'copied: C:/a/b.ts:250:15\n/c.ts',
      'printed: Copied 2 paths to the clipboard.',
    ])
  })

  it('should give the app of the type of a file its path alone, and the editor its place apart', async () => {
    await run(['openInEditor', 'openWithDefaultApp'], ['/a.ts'], ['-f', 'src'], [['/a.ts', '2:3']])
    expect(done.steps).toEqual(['in editor: /a.ts at 2:3', 'with app: /a.ts'])
  })

  it('should do the actions in its own order, whichever order they are chosen in', async () => {
    const chosen: SearchAction[] = ['openWithDefaultApp', 'openInEditor', 'copyCommand', 'copyPaths', 'print']
    await run(chosen, ['/a.ts'], ['-f', 'src'])
    expect(done.steps).toEqual([
      'printed: /a.ts',
      'copied: /a.ts',
      'printed: Copied 1 path to the clipboard.',
      'copied: bfind -f src',
      'printed: Copied the command: bfind -f src to the clipboard.',
      'in editor: /a.ts',
      'with app: /a.ts',
    ])
  })

  it('should save the search as a preset after the clipboard and before what opens', async () => {
    await run(['openInEditor', 'savePreset', 'copyPaths'], ['/a.ts'], ['-f', 'src'])
    expect(done.steps).toEqual([
      'copied: /a.ts',
      'printed: Copied 1 path to the clipboard.',
      'saved: -f src',
      'in editor: /a.ts',
    ])
  })
})
