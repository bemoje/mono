import type { SearchAction } from '../../../../src/actions/search/prompt/SearchAction'
import { afterAll } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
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
    openInEditor: async (fspaths: string[]) => {
      return void done.steps.push(`in editor: ${fspaths.join(', ')}`)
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

  it('should do nothing without actions', async () => {
    await runSearchActions([], ['/a/b.ts'], ['-f', 'src'])
    expect(done.steps).toEqual([])
  })

  it('should print each path on a line of its own', async () => {
    await runSearchActions(['print'], ['/a/b.ts', '/c d/e.ts'], ['-f', 'src'])
    expect(done.steps).toEqual(['printed: /a/b.ts', 'printed: /c d/e.ts'])
  })

  it('should copy the paths, a line each, and say how many', async () => {
    await runSearchActions(['copyPaths'], ['/a/b.ts', '/c d/e.ts'], ['-f', 'src'])
    expect(done.steps).toEqual(['copied: /a/b.ts\n/c d/e.ts', 'printed: Copied 2 paths to the clipboard.'])
  })

  it('should say one path as one', async () => {
    await runSearchActions(['copyPaths'], ['/a/b.ts'], ['-f', 'src'])
    expect(done.steps.at(-1)).toBe('printed: Copied 1 path to the clipboard.')
  })

  it('should copy the command that searches for what was typed, and say it', async () => {
    await runSearchActions(['copyCommand'], ['/a/b.ts'], ['docs', '-f', 'src', 'index.ts', '-t', 'useMemo'])
    const command = 'bfind f docs -f src index.ts -t useMemo'
    expect(done.steps).toEqual([`copied: ${command}`, `printed: Copied the command: ${command} to the clipboard.`])
  })

  it('should quote a word of the command that a shell would read otherwise, as a POSIX shell takes it', async () => {
    await runSearchActions(['copyCommand'], [], ['-f', 'a|b', '*.ts', `it's`, 'C:/x-y_z@1%+=,.ts'])
    expect(done.steps[0]).toBe(`copied: bfind f -f 'a|b' '*.ts' 'it'\\''s' C:/x-y_z@1%+=,.ts`)
  })

  it('should double a single quote in a quoted word on Windows', async () => {
    done.isWindows = true
    await runSearchActions(['copyCommand'], [], ['-f', `it's`])
    expect(done.steps[0]).toBe(`copied: bfind f -f 'it''s'`)
  })

  it('should open the files in the editor, and with the app of their type', async () => {
    await runSearchActions(['openInEditor'], ['/a/b.ts', '/c.ts'], ['-f', 'src'])
    await runSearchActions(['openWithDefaultApp'], ['/a/b.pdf'], ['-f', 'src'])
    expect(done.steps).toEqual(['in editor: /a/b.ts, /c.ts', 'with app: /a/b.pdf'])
  })

  it('should do the actions in its own order, whichever order they are chosen in', async () => {
    const chosen: SearchAction[] = ['openWithDefaultApp', 'openInEditor', 'copyCommand', 'copyPaths', 'print']
    await runSearchActions(chosen, ['/a.ts'], ['-f', 'src'])
    expect(done.steps).toEqual([
      'printed: /a.ts',
      'copied: /a.ts',
      'printed: Copied 1 path to the clipboard.',
      'copied: bfind f -f src',
      'printed: Copied the command: bfind f -f src to the clipboard.',
      'in editor: /a.ts',
      'with app: /a.ts',
    ])
  })

  it('should save the search as a preset after the clipboard and before what opens', async () => {
    await runSearchActions(['openInEditor', 'savePreset', 'copyPaths'], ['/a.ts'], ['-f', 'src'])
    expect(done.steps).toEqual([
      'copied: /a.ts',
      'printed: Copied 1 path to the clipboard.',
      'saved: -f src',
      'in editor: /a.ts',
    ])
  })
})
