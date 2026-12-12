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
      { path: [] },
      { file: [] },
      { regex: [] },
      { ext: [] },
      { glob: '' },
      { cwd: '.' },
      { relative: true },
    ]) {
      expect(searchesTooMuch(options), JSON.stringify(options)).toBe(true)
    }
  })

  it('should be too much with one character of the path, whatever else is given', () => {
    expect(searchesTooMuch({ path: ['a'] })).toBe(true)
    expect(searchesTooMuch({ path: ['|'] })).toBe(true)
    expect(searchesTooMuch({ path: ['a'], file: ['x'] })).toBe(true)
    expect(searchesTooMuch({ path: [''], glob: 'x' })).toBe(true)
  })

  it('should not be too much from two characters of the path, in one term or more', () => {
    expect(searchesTooMuch({ path: ['ab'] })).toBe(false)
    expect(searchesTooMuch({ path: ['a', 'b'] })).toBe(false)
    expect(searchesTooMuch({ path: ['a|b'] })).toBe(false)
  })

  it('should not be too much without terms of the path when another option narrows it', () => {
    for (const options of [{ file: ['x'] }, { regex: ['x'] }, { glob: '*' }, { ext: ['ts'] }, { type: ['ts'] }]) {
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
    expect(new Search(index, 1, () => {}).find({ path: ['a'] })).toEqual({ terms: ['a'] })
    expect(asked).toEqual([])
  })

  it('should give the paths of the index, searched by the terms with forward slashes', () => {
    const { index, asked } = indexOf([guide, readme])
    const found = new Search(index, 1, () => {}).find({ path: ['docs\\guide'], ext: ['md'] })
    expect(found).toEqual({ terms: ['docs/guide'], paths: [guide, readme], content: undefined })
    expect(asked).toEqual([{ path: ['docs/guide'], ext: ['md'] }])
  })

  it('should give no paths while there is no index', () => {
    const { index } = indexOf(undefined)
    expect(new Search(index, 1, () => {}).find({ path: ['docs'] })).toEqual({ terms: ['docs'] })
  })

  it('should search the contents of the paths found for the terms of the content, and tell as it finds', async () => {
    const { index } = indexOf([guide, readme])
    const onProgress = vi.fn()
    const { content } = new Search(index, 1, onProgress).find({ path: ['md'], file: ['guide'] })
    await vi.waitFor(() => {
      return expect(content?.done).toBe(true)
    })
    expect(content).toEqual({ matches: [guide], searched: 2, tooSlow: 0, total: 2, done: true })
    expect(onProgress).toHaveBeenCalled()
  })

  it('should search the contents for the regexes too', async () => {
    const { index } = indexOf([guide, readme])
    const { content } = new Search(index, 1, () => {}).find({
      file: ['a'],
      regex: ['^(a|no)\\w*\\s', 'THINGS$'],
    })
    await vi.waitFor(() => {
      return expect(content?.done).toBe(true)
    })
    expect(content?.matches).toEqual([guide])
  })

  it('should not search the contents when no term of the content is left', () => {
    const { index } = indexOf([guide, readme])
    const found = new Search(index, 1, () => {}).find({ path: ['md'], file: ['|'] })
    expect(found).toEqual({ terms: ['md'], paths: [guide, readme] })
  })

  it('should say what is wrong with a regex that is none, and not ask the index', () => {
    const { index, asked } = indexOf([guide, readme])
    expect(new Search(index, 1, () => {}).find({ path: ['md'], regex: ['a('] })).toEqual({
      terms: ['md'],
      problem: 'SyntaxError: Invalid regular expression: /a(/im: Unterminated group',
    })
    expect(asked).toEqual([])
  })

  it('should stop the search of the contents when the next one starts', async () => {
    const { index } = indexOf([guide, readme])
    const search = new Search(index, 1, () => {})
    const first = search.find({ file: ['guide'] }).content
    const second = search.find({ file: ['nothing'] }).content
    await vi.waitFor(() => {
      return expect(second?.done).toBe(true)
    })
    expect(second?.matches).toEqual([readme])
    expect(first).toMatchObject({ matches: [], done: false })
  })

  it('should stop the search of the contents when it is closed', async () => {
    const { index } = indexOf([guide, readme])
    const search = new Search(index, 1, () => {})
    const { content } = search.find({ file: ['guide'] })
    search.close()
    await new Promise((resolve) => {
      return setTimeout(resolve, 50)
    })
    expect(content).toMatchObject({ matches: [], done: false })
  })
})
