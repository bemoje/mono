import type { LiveIndex } from '../actions/search/paths/LiveIndex'
import { Search } from '../actions/search/Search'
import type { SearchOptions } from '../actions/search/SearchOptions'
import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { makeTempDir } from './helpers/makeTempDir'
import { searchesTooMuch } from '../actions/search/Search'
import { vi } from 'vitest'

// No thread of bfind in a test: the search of the contents is served in this one
vi.mock('../actions/search/content/startContentSearchThread', async () => {
  const { contentSearchInThisThread } = await import('./helpers/contentSearchInThisThread')
  return { startContentSearchThread: contentSearchInThisThread }
})

describe(searchesTooMuch.name, () => {
  it('should be too much with nothing to search by', () => {
    for (const options of [
      {},
      { filepath: [] },
      { filepath: ['|'] },
      { text: [] },
      { ext: [] },
      { cwd: '.' },
      { relative: true },
    ]) {
      expect(searchesTooMuch(options), JSON.stringify(options)).toBe(true)
    }
  })

  it('should be too much with one character of the path, whatever else is given', () => {
    expect(searchesTooMuch({ filepath: ['a'] })).toBe(true)
    expect(searchesTooMuch({ filepath: ['a'], text: ['x'] })).toBe(true)
  })

  it('should not count the wildcards of a glob', () => {
    for (const path of [['*'], ['**/*', '?'], ['a*'], ['a/**'], ['*.[ch]']]) {
      expect(searchesTooMuch({ filepath: path }), path.join(' ')).toBe(true)
    }
    for (const path of [['*.c'], ['a*b'], ['ab/**']]) {
      expect(searchesTooMuch({ filepath: path }), path.join(' ')).toBe(false)
    }
  })

  it('should count the globs of the name as those of the path', () => {
    expect(searchesTooMuch({ basename: ['a'] })).toBe(true)
    expect(searchesTooMuch({ basename: ['*.c'] })).toBe(false)
    expect(searchesTooMuch({ basename: ['a'], filepath: ['b'] })).toBe(false)
    expect(searchesTooMuch({ ignoreBasename: ['test'] })).toBe(true)
  })

  it('should not count what is ignored', () => {
    for (const options of [
      { filepath: ['!src'] },
      { ignoreFilepath: ['src'] },
      { ignoreExt: ['ts'] },
      { filepath: ['a', '!src'] },
    ]) {
      expect(searchesTooMuch(options), JSON.stringify(options)).toBe(true)
    }
    expect(searchesTooMuch({ filepath: ['!src'], ext: ['ts'] })).toBe(false)
    expect(searchesTooMuch({ filepath: ['ab'], ignoreFilepath: ['src'] })).toBe(false)
  })

  it('should not be too much from two characters of the path, in one term or more', () => {
    expect(searchesTooMuch({ filepath: ['ab'] })).toBe(false)
    expect(searchesTooMuch({ filepath: ['a', 'b'] })).toBe(false)
    expect(searchesTooMuch({ filepath: ['a|b'] })).toBe(false)
  })

  it('should not be too much without terms of the path when another option narrows it', () => {
    for (const options of [{ text: ['x'] }, { ext: ['ts'] }, { ext: ['.md'] }, { filepath: ['|'], text: ['x'] }]) {
      expect(searchesTooMuch(options), JSON.stringify(options)).toBe(false)
    }
  })
})

describe(Search.name, () => {
  const dirpath = makeTempDir('Search', { 'guide.md': 'a guide of things', 'README.md': 'nothing here' })
  const guide = `${dirpath}/guide.md`
  const readme = `${dirpath}/README.md`
  afterAll(() => {
    return fs.rmSync(dirpath, { recursive: true, force: true })
  })

  /** An index of the two files, that tells what it was asked for. */
  function indexOf(paths: string[] | undefined) {
    const asked: SearchOptions[] = []
    const index: LiveIndex = {
      search: (options) => {
        asked.push(options)
        return paths
      },
      status: () => {
        return undefined
      },
      failed: () => {
        return false
      },
      close: () => {},
    }
    return { index, asked }
  }

  it('should not ask the index when the search would find too much', () => {
    const { index, asked } = indexOf([guide, readme])
    expect(new Search(index, 1, () => {}).find({ filepath: ['a'] })).toEqual({ pathLiterals: ['a'] })
    expect(asked).toEqual([])
  })

  it('should give the paths of the index, and what the globs wanted are written with, with forward slashes', () => {
    const { index, asked } = indexOf([guide, readme])
    const options = { filepath: ['docs\\guide', '*.md', '!x'], ignoreFilepath: ['y'], ext: ['.md'] }
    const found = new Search(index, 1, () => {}).find(options)
    expect(found).toEqual({ pathLiterals: ['docs/guide', '.md'], paths: [guide, readme], content: undefined })
    expect(asked).toEqual([options])
  })

  it('should give no paths while there is no index', () => {
    const { index } = indexOf(undefined)
    expect(new Search(index, 1, () => {}).find({ filepath: ['docs'] })).toEqual({ pathLiterals: ['docs'] })
  })

  it('should search the contents of the paths found for the regexes of the content, and tell as it finds', async () => {
    const { index } = indexOf([guide, readme])
    const onProgress = vi.fn()
    const { content } = new Search(index, 1, onProgress).find({ filepath: ['md'], text: ['guide'] })
    await vi.waitFor(() => {
      return expect(content?.done).toBe(true)
    })
    expect(content).toEqual({ matches: [guide], searched: 2, tooSlow: 0, total: 2, done: true })
    expect(onProgress).toHaveBeenCalled()
  })

  it('should find the files that every regex matches, in the case written unless with /i', async () => {
    const { index } = indexOf([guide, readme])
    const search = new Search(index, 1, () => {})
    const anyCase = search.find({ text: ['a', '^(a|no)\\w*\\s', '/THINGS$/i'] }).content
    await vi.waitFor(() => {
      return expect(anyCase?.done).toBe(true)
    })
    expect(anyCase?.matches).toEqual([guide])

    const cased = search.find({ text: ['THINGS$'] }).content
    await vi.waitFor(() => {
      return expect(cased?.done).toBe(true)
    })
    expect(cased?.matches).toEqual([])
  })

  it('should not search the contents when no term of the content is left', () => {
    const { index } = indexOf([guide, readme])
    const found = new Search(index, 1, () => {}).find({ filepath: ['md'], text: ['|'] })
    expect(found).toEqual({ pathLiterals: ['md'], paths: [guide, readme] })
  })

  it('should say what is wrong with a regex that is none, and not ask the index', () => {
    const { index, asked } = indexOf([guide, readme])
    expect(new Search(index, 1, () => {}).find({ filepath: ['md'], text: ['a('] })).toEqual({
      pathLiterals: ['md'],
      problem: 'SyntaxError: Invalid regular expression: /a(/m: Unterminated group',
    })
    expect(asked).toEqual([])
  })

  it('should stop the search of the contents when the next one starts', async () => {
    const { index } = indexOf([guide, readme])
    const search = new Search(index, 1, () => {})
    const first = search.find({ text: ['guide'] }).content
    const second = search.find({ text: ['nothing'] }).content
    await vi.waitFor(() => {
      return expect(second?.done).toBe(true)
    })
    expect(second?.matches).toEqual([readme])
    expect(first).toMatchObject({ matches: [], done: false })
  })

  it('should stop the search of the contents when it is closed', async () => {
    const { index } = indexOf([guide, readme])
    const search = new Search(index, 1, () => {})
    const { content } = search.find({ text: ['guide'] })
    search.close()
    await new Promise((resolve) => {
      return setTimeout(resolve, 50)
    })
    expect(content).toMatchObject({ matches: [], done: false })
  })
})
