import { EventEmitter } from 'node:events'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { makeTempDir } from '../../helpers/makeTempDir'
import { printSearch } from '../../../src/actions/search/printSearch'
import { saveIndex } from '../../../src/actions/buildIndex/saveIndex'
import { testConfig } from '../../helpers/testConfig'
import upath from 'upath'
import { vi } from 'vitest'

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

describe(printSearch.name, () => {
  const root = makeTempDir('printSearch', {
    'docs/guide.md': 'a guide of things',
    'docs/README.md': 'nothing',
    'a.ts': '',
    // A regex that backtracks takes minutes in it
    'docs/slow.txt': `${'a'.repeat(40)}b`,
  })
  const FSPATHS = [`${root}/docs/guide.md`, `${root}/docs/README.md`, `${root}/a.ts`]
  const cwdBefore = process.cwd()
  const config = testConfig()
  const printed = { out: [] as unknown[], err: [] as unknown[] }
  const exitCodeBefore = process.exitCode

  beforeEach(() => {
    // Not mocked: the contents are read by their relative paths
    process.chdir(root)
    fs.emptyDirSync(appData)
    builds.started = []
    printed.out = []
    printed.err = []
    vi.spyOn(console, 'log').mockImplementation((line) => {
      return void printed.out.push(line)
    })
    vi.spyOn(console, 'error').mockImplementation((line) => {
      return void printed.err.push(line)
    })
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
    process.exitCode = exitCodeBefore
    process.chdir(cwdBefore)
  })
  afterAll(() => {
    return fs.removeSync(root)
  })

  it('should print the paths found, a line each, and leave the exit code', async () => {
    await saveIndex(config, Date.now(), FSPATHS)
    await printSearch(config, { filepath: ['docs'] })
    expect(printed.out).toEqual(['docs/guide.md', 'docs/README.md'])
    expect(printed.err).toEqual([])
    expect(process.exitCode).toBe(exitCodeBefore)
    expect(builds.started).toHaveLength(0)
  })

  it('should print only the files whose content the regexes match, once all are searched', async () => {
    await saveIndex(config, Date.now(), FSPATHS)
    await printSearch(config, { filepath: ['docs'], text: ['^a\\s', 'things$'] })
    expect(printed.out).toEqual(['docs/guide.md'])
  })

  it('should print each path with the place of its match after it, with line numbers', async () => {
    await saveIndex(config, Date.now(), FSPATHS)
    await printSearch(config, { filepath: ['docs'], text: ['things|nothing'], lineNumbers: true })
    expect([...printed.out].sort()).toEqual(['docs/README.md:1:1', 'docs/guide.md:1:12'])
  })

  it('should print a path outside the current working directory absolute, with the place of its match', async () => {
    await saveIndex(config, Date.now(), FSPATHS)
    process.chdir(`${root}/docs`)
    await printSearch(config, { cwd: root, text: ['guide'], lineNumbers: true })
    await printSearch(config, { filepath: ['guide'], text: ['guide'], absolute: true })
    expect(printed.out).toEqual(['guide.md:1:3', `${root}/docs/guide.md`])
  })

  it('should tell on stderr that nothing is indexed in the current working directory, and name -c', async () => {
    const roots = testConfig({ rootdirs: [`${root}/docs`] })
    await saveIndex(roots, Date.now(), [`${root}/docs/guide.md`])
    process.chdir(cwdBefore)
    await printSearch(roots, { filepath: ['guide'], cwd: `${root}/nowhere` })
    expect(printed.out).toEqual([])
    expect(printed.err).toEqual([
      `Nothing is indexed in ${root}/nowhere. Search another directory with -c <dir>, in rootdirs of the config: ${root}/docs`,
    ])
    expect(process.exitCode).toBe(1)
  })

  it('should print the paths alone with line numbers but no regex of the content', async () => {
    await saveIndex(config, Date.now(), FSPATHS)
    await printSearch(config, { filepath: ['docs'], lineNumbers: true })
    expect(printed.out).toEqual(['docs/guide.md', 'docs/README.md'])
  })

  it('should match the case of the content, unless a regex says otherwise', async () => {
    await saveIndex(config, Date.now(), FSPATHS)
    await printSearch(config, { filepath: ['docs'], text: ['GUIDE|nothing'] })
    expect(printed.out).toEqual(['docs/README.md'])
    printed.out = []
    await printSearch(config, { filepath: ['docs'], text: ['/GUIDE/i'] })
    expect(printed.out).toEqual(['docs/guide.md'])
  })

  it('should not print the files that an option ignores', async () => {
    await saveIndex(config, Date.now(), FSPATHS)
    await printSearch(config, { ext: ['.md', 'ts', '!ts'], filepath: ['!readme'] })
    expect(printed.out).toEqual(['docs/guide.md'])
  })

  it('should tell on stderr of the files that a regex took too long in, and print the others', async () => {
    await saveIndex(config, Date.now(), [...FSPATHS, `${root}/docs/slow.txt`])
    await printSearch(config, { filepath: ['docs'], text: ['(a+)+$|^nothing'] })
    expect(printed.out).toEqual(['docs/README.md'])
    expect(printed.err).toEqual(['1 file skipped: a regex took too long in it'])
  })

  it('should fail for a regex that is none', async () => {
    await saveIndex(config, Date.now(), FSPATHS)
    await expect(printSearch(config, { filepath: ['docs'], text: ['a('] })).rejects.toThrow(
      'SyntaxError: Invalid regular expression: /a(/m: Unterminated group'
    )
    expect(printed.out).toEqual([])
  })

  it('should fail for -a, which says what enter in the prompt does', async () => {
    await saveIndex(config, Date.now(), FSPATHS)
    await expect(printSearch(config, { filepath: ['docs'], action: ['print'] })).rejects.toThrow(
      '-a says what enter in the prompt does: without the prompt, the paths are printed.'
    )
    expect(printed.out).toEqual([])
  })

  it('should print nothing and set the exit code to 1 when nothing is found', async () => {
    await saveIndex(config, Date.now(), FSPATHS)
    await printSearch(config, { filepath: ['zzz'] })
    expect(printed.out).toEqual([])
    expect(printed.err).toEqual([])
    expect(process.exitCode).toBe(1)
  })

  it('should not search for what would find too much', async () => {
    await saveIndex(config, Date.now(), FSPATHS)
    await expect(printSearch(config, { filepath: ['a'] })).rejects.toThrow(
      'Give two characters or more of the path, or another option to search by.'
    )
    expect(printed.out).toEqual([])
  })

  it('should wait for the index to be built when there is none, and say so on stderr', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const search = printSearch(config, { filepath: ['docs'] })
    expect(printed.err).toEqual(['Building the index: the search starts when it is done...'])
    expect(printed.out).toEqual([])

    await saveIndex(config, Date.now(), FSPATHS)
    builds.started[0].emit('exit', 0)
    vi.advanceTimersByTime(500)
    await search
    expect(printed.out).toEqual(['docs/guide.md', 'docs/README.md'])
  })

  it('should fail when there is no index and it cannot be built', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const search = printSearch(config, { filepath: ['docs'] })
    builds.started[0].emit('exit', 1)
    vi.advanceTimersByTime(500)
    await expect(search).rejects.toThrow('The index could not be built: see ')
  })
})
