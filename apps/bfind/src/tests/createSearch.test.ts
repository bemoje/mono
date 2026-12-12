import type { LiveIndex } from '../actions/search/paths/LiveIndex'
import type { SearchOptions } from '../actions/search/SearchOptions'
import { afterAll } from 'vitest'
import { createSearch } from '../actions/search/createSearch'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { makeTempDir } from './helpers/makeTempDir'
import { searchesTooMuch } from '../actions/search/createSearch'
import { vi } from 'vitest'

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

describe(createSearch.name, () => {
  const dirpath = makeTempDir('createSearch', { 'guide.md': 'a guide of things', 'README.md': 'nothing here' })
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
    expect(createSearch(index, 1, () => {}).find({ path: ['a'] })).toEqual({ terms: ['a'] })
    expect(asked).toEqual([])
  })

  it('should give the paths of the index, searched by the terms with forward slashes', () => {
    const { index, asked } = indexOf([guide, readme])
    const found = createSearch(index, 1, () => {}).find({ path: ['docs\\guide'], ext: ['md'] })
    expect(found).toEqual({ terms: ['docs/guide'], paths: [guide, readme], content: undefined })
    expect(asked).toEqual([{ path: ['docs/guide'], ext: ['md'] }])
  })

  it('should give no paths while there is no index', () => {
    const { index } = indexOf(undefined)
    expect(createSearch(index, 1, () => {}).find({ path: ['docs'] })).toEqual({ terms: ['docs'] })
  })

  it('should search the contents of the paths found for the terms of the content, and tell as it finds', async () => {
    const { index } = indexOf([guide, readme])
    const onProgress = vi.fn()
    const { content } = createSearch(index, 1, onProgress).find({ path: ['md'], file: ['guide'] })
    await vi.waitFor(() => {
      return expect(content?.done).toBe(true)
    })
    expect(content).toEqual({ matches: [guide], searched: 2, total: 2, done: true })
    expect(onProgress).toHaveBeenCalled()
  })

  it('should search the contents for the regexes too', async () => {
    const { index } = indexOf([guide, readme])
    const { content } = createSearch(index, 1, () => {}).find({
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
    const found = createSearch(index, 1, () => {}).find({ path: ['md'], file: ['|'] })
    expect(found).toEqual({ terms: ['md'], paths: [guide, readme] })
  })

  it('should say what is wrong with a regex that is none, and not ask the index', () => {
    const { index, asked } = indexOf([guide, readme])
    expect(createSearch(index, 1, () => {}).find({ path: ['md'], regex: ['a('] })).toEqual({
      terms: ['md'],
      problem: 'SyntaxError: Invalid regular expression: /a(/im: Unterminated group',
    })
    expect(asked).toEqual([])
  })

  it('should stop the search of the contents when it is stopped', async () => {
    const { index } = indexOf([guide, readme])
    const search = createSearch(index, 1, () => {})
    const { content } = search.find({ file: ['guide'] })
    search.stop()
    await new Promise((resolve) => {
      return setTimeout(resolve, 50)
    })
    expect(content).toMatchObject({ matches: [], done: false })
  })
})
