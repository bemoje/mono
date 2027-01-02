import { EventEmitter } from 'node:events'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { makeTempDir } from '../../helpers/makeTempDir'
import { searchOnce } from '../../../src/actions/search/searchOnce'
import type { SearchOptions } from '../../../src/actions/search/SearchOptions'
import { saveIndex } from '../../../src/actions/buildIndex/saveIndex'
import { stripVTControlCharacters } from 'node:util'
import { testIndexCommand } from '../../helpers/testIndexCommand'
import { testRecipe } from '../../helpers/testRecipe'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { emptyWhenFree } from '../../helpers/emptyWhenFree'

/** What was opened and copied: no program, app or clipboard in a test. */
const done = vi.hoisted(() => {
  return { withCommand: vi.fn(), withApp: vi.fn(), copy: vi.fn() }
})

vi.mock('../../../src/actions/search/openWithCommand', () => {
  return { openWithCommand: done.withCommand }
})
vi.mock('../../../src/actions/search/openWithDefaultApp', () => {
  return { openWithDefaultApp: done.withApp }
})
vi.mock('clipboardy', () => {
  return { default: { write: done.copy } }
})

const appData = await vi.hoisted(async () => {
  return (await import('../../helpers/useTempAppData')).useTempAppData()
})

/** The builds that were started in the background: no process in a test, each ends when the test says so. */
const builds = vi.hoisted(() => {
  return { started: [] as EventEmitter[] }
})

vi.mock('../../../src/indexStore/startBackgroundIndex', () => {
  return {
    startBackgroundIndex: () => {
      const build = new EventEmitter()
      builds.started.push(build)
      return build
    },
  }
})

// No thread of bfind in a test: the search of the contents is served in this one
vi.mock('../../../src/actions/search/content/startContentSearchThread', async () => {
  const { contentSearchInThisThread } = await import('../../helpers/contentSearchInThisThread')
  return { startContentSearchThread: contentSearchInThisThread }
})

describe(searchOnce.name, () => {
  const root = makeTempDir('searchOnce', {
    'docs/guide.md': 'a guide of things',
    'docs/README.md': 'nothing',
    'a.ts': '',
    // A regex that backtracks takes minutes in it
    'docs/slow.txt': `${'a'.repeat(40)}b`,
  })
  const FSPATHS = [`${root}/docs/guide.md`, `${root}/docs/README.md`, `${root}/a.ts`]
  const cwdBefore = process.cwd()
  const printed = { out: [] as unknown[], err: [] as unknown[] }
  const exitCodeBefore = process.exitCode

  beforeEach(async () => {
    // Not mocked: the contents are read by their relative paths
    process.chdir(root)
    await emptyWhenFree(appData)
    builds.started = []
    printed.out = []
    printed.err = []
    vi.spyOn(console, 'log').mockImplementation((line) => {
      return void printed.out.push(line)
    })
    vi.spyOn(console, 'error').mockImplementation((line) => {
      return void printed.err.push(line)
    })
    done.withCommand.mockReset()
    done.withApp.mockReset()
    done.copy.mockReset()
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
    process.exitCode = exitCodeBefore
    process.chdir(cwdBefore)
  })
  afterAll(() => {
    return removeWhenFree(root)
  })

  /** Searches with the options, in any case, with a command line that the search does not read. */
  const search = (options: SearchOptions) => {
    const upkeep = { reindexAfterMinutes: 10, indexCommand: testIndexCommand() }
    return searchOnce({ caseInsensitive: true, ...options }, ['docs'], upkeep)
  }

  it('should print the paths found, a line each, and leave the exit code', async () => {
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    await search({ anywhereGlobs: ['docs'] })
    expect(printed.out).toEqual(['docs/guide.md', 'docs/README.md'])
    expect(printed.err).toEqual([])
    expect(process.exitCode).toBe(exitCodeBefore)
    expect(builds.started).toHaveLength(0)
  })

  it('should print only the files whose content the regexes match, once all are searched', async () => {
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    await search({ anywhereGlobs: ['docs'], contentRegex: ['^a\\s', 'things$'] })
    expect(printed.out).toEqual(['docs/guide.md'])
  })

  it('should print each path with the place of its match after it, with line numbers', async () => {
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    await search({ anywhereGlobs: ['docs'], contentRegex: ['things|nothing'], lineNumbers: true })
    expect([...printed.out].sort()).toEqual(['docs/README.md:1:1', 'docs/guide.md:1:12'])
  })

  it('should print a path outside the current working directory absolute, with the place of its match', async () => {
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    process.chdir(`${root}/docs`)
    await search({ cwd: root, contentRegex: ['guide'], lineNumbers: true })
    await search({ anywhereGlobs: ['guide'], contentRegex: ['guide'], absolute: true })
    expect(printed.out).toEqual(['guide.md:1:3', `${root}/docs/guide.md`])
  })

  it('should tell on stderr that nothing is indexed in the current working directory, and name -c', async () => {
    await saveIndex(testRecipe({ rootdirs: [`${root}/docs`] }), Date.now(), [`${root}/docs/guide.md`])
    process.chdir(cwdBefore)
    await search({ anywhereGlobs: ['guide'], cwd: `${root}/nowhere` })
    expect(printed.out).toEqual([])
    expect(printed.err).toEqual([
      `Nothing is indexed in ${root}/nowhere. Search another directory with -c <dir>, in the rootdirs of the index: ${root}/docs`,
    ])
    expect(process.exitCode).toBe(1)
  })

  it('should print the paths alone with line numbers but no regex of the content', async () => {
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    await search({ anywhereGlobs: ['docs'], lineNumbers: true })
    expect(printed.out).toEqual(['docs/guide.md', 'docs/README.md'])
  })

  it('should match the case of the content, unless a regex says otherwise', async () => {
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    await search({ anywhereGlobs: ['docs'], contentRegex: ['GUIDE|nothing'] })
    expect(printed.out).toEqual(['docs/README.md'])
    printed.out = []
    await search({ anywhereGlobs: ['docs'], contentRegex: ['/GUIDE/i'] })
    expect(printed.out).toEqual(['docs/guide.md'])
  })

  it('should not print the files that an option ignores', async () => {
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    await search({ ext: ['.md', 'ts', '!ts'], anywhereGlobs: ['!readme'] })
    expect(printed.out).toEqual(['docs/guide.md'])
  })

  it('should tell on stderr of the files that a regex took too long in, and print the others', async () => {
    await saveIndex(testRecipe(), Date.now(), [...FSPATHS, `${root}/docs/slow.txt`])
    await search({ anywhereGlobs: ['docs'], contentRegex: ['(a+)+$|^nothing'] })
    expect(printed.out).toEqual(['docs/README.md'])
    expect(printed.err).toEqual(['1 file skipped: a regex took too long in it'])
  })

  it('should fail for a regex that is none', async () => {
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    await expect(search({ anywhereGlobs: ['docs'], contentRegex: ['a('] })).rejects.toThrow(
      'SyntaxError: Invalid regular expression: /a(/m: Unterminated group'
    )
    expect(printed.out).toEqual([])
  })

  it('should do what the options say with all the files found, and print nothing to stdout', async () => {
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    await search({ anywhereGlobs: ['docs'], open: 'code', clip: 'paths' })
    expect(done.withCommand).toHaveBeenCalledExactlyOnceWith(
      ['code'],
      ['docs/guide.md', 'docs/README.md'],
      new Map()
    )
    expect(done.copy).toHaveBeenCalledExactlyOnceWith('docs/guide.md\ndocs/README.md')
    expect(printed.out).toEqual([])
    expect(stripVTControlCharacters(String(printed.err[0]))).toBe('Copied 2 paths to the clipboard.')
  })

  it('should print the paths too with --pipe, and copy the command of the search', async () => {
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    await search({ anywhereGlobs: ['guide'], pipe: true, clip: 'command' })
    expect(printed.out).toEqual(['docs/guide.md'])
    expect(done.copy).toHaveBeenCalledExactlyOnceWith('bfind docs')
  })

  it('should print the paths with --no-pipe and nothing else to do', async () => {
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    await search({ anywhereGlobs: ['guide'], pipe: false })
    expect(printed.out).toEqual(['docs/guide.md'])
  })

  it('should open with the app of the OS, and at the places of the matches with line numbers', async () => {
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    await search({ anywhereGlobs: ['docs'], contentRegex: ['guide'], lineNumbers: true, open: '' })
    await search({ anywhereGlobs: ['docs'], contentRegex: ['guide'], lineNumbers: true, open: 'code' })
    expect(done.withApp).toHaveBeenCalledExactlyOnceWith(['docs/guide.md'])
    expect(done.withCommand).toHaveBeenCalledExactlyOnceWith(
      ['code'],
      ['docs/guide.md'],
      new Map([['docs/guide.md', '1:3']])
    )
  })

  it('should fail for more files than are opened, before anything is done', async () => {
    await saveIndex(testRecipe(), Date.now(), [...FSPATHS, `${root}/docs/slow.txt`])
    await expect(search({ ext: ['md', 'ts', 'txt'], open: '', pipe: true, clip: 'paths' })).rejects.toThrow(
      'Open each with the app of the OS for its type: at most 3 files. 4 are found.'
    )
    expect(printed.out).toEqual([])
    expect(done.copy).not.toHaveBeenCalled()
    expect(done.withApp).not.toHaveBeenCalled()
  })

  it('should do nothing with no files found, and set the exit code to 1', async () => {
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    await search({ anywhereGlobs: ['zzz'], open: '', clip: 'command' })
    expect(done.withApp).not.toHaveBeenCalled()
    expect(done.copy).not.toHaveBeenCalled()
    expect(process.exitCode).toBe(1)
  })

  it('should print nothing and set the exit code to 1 when nothing is found', async () => {
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    await search({ anywhereGlobs: ['zzz'] })
    expect(printed.out).toEqual([])
    expect(printed.err).toEqual([])
    expect(process.exitCode).toBe(1)
  })

  it('should not search for what would find too much', async () => {
    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    await expect(search({ anywhereGlobs: ['a'] })).rejects.toThrow(
      'Give two characters or more of the path, or another option to search by.'
    )
    expect(printed.out).toEqual([])
  })

  it('should wait for the index to be built when there is none, and say so on stderr', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const searching = search({ anywhereGlobs: ['docs'] })
    expect(printed.err).toEqual(['Building the index: the search starts when it is done...'])
    expect(printed.out).toEqual([])

    await saveIndex(testRecipe(), Date.now(), FSPATHS)
    builds.started[0].emit('exit', 0)
    vi.advanceTimersByTime(500)
    await searching
    expect(printed.out).toEqual(['docs/guide.md', 'docs/README.md'])
  })

  it('should fail when there is no index and it cannot be built', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const searching = search({ anywhereGlobs: ['docs'] })
    builds.started[0].emit('exit', 1)
    vi.advanceTimersByTime(500)
    await expect(searching).rejects.toThrow('The index could not be built: see ')
  })
})
