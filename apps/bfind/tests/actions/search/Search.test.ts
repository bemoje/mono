import type { LiveIndex } from '../../../src/actions/search/paths/LiveIndex'
import { Search } from '../../../src/actions/search/Search'
import type { SearchOptions } from '../../../src/actions/search/SearchOptions'
import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { makeTempDir } from '../../helpers/makeTempDir'
import { searchesTooMuch } from '../../../src/actions/search/Search'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

// No thread of bfind in a test: the search of the contents is served in this one
vi.mock('../../../src/actions/search/content/startContentSearchThread', async () => {
  const { contentSearchInThisThread } = await import('../../helpers/contentSearchInThisThread')
  return { startContentSearchThread: contentSearchInThisThread }
})

describe(searchesTooMuch.name, () => {
  it('should be too much with nothing to search by', () => {
    for (const options of [
      {},
      { anywhereGlobs: [] },
      { anywhereGlobs: ['|'] },
      { contentRegex: [] },
      { ext: [] },
      { cwd: '.' },
      { absolute: true },
    ]) {
      expect(searchesTooMuch(options), JSON.stringify(options)).toBe(true)
    }
  })

  it('should be too much with one character of the path, whatever else is given', () => {
    expect(searchesTooMuch({ anywhereGlobs: ['a'] })).toBe(true)
    expect(searchesTooMuch({ anywhereGlobs: ['a'], contentRegex: ['x'] })).toBe(true)
  })

  it('should not count the wildcards of a glob', () => {
    for (const glob of [['*'], ['**/*', '?'], ['a*'], ['a/**'], ['*.[ch]']]) {
      expect(searchesTooMuch({ glob }), glob.join(' ')).toBe(true)
    }
    for (const glob of [['*.c'], ['a*b'], ['ab/**']]) {
      expect(searchesTooMuch({ glob }), glob.join(' ')).toBe(false)
    }
  })

  it('should count the globs as those found anywhere', () => {
    expect(searchesTooMuch({ glob: ['a'] })).toBe(true)
    expect(searchesTooMuch({ glob: ['a'], anywhereGlobs: ['b'] })).toBe(false)
    expect(searchesTooMuch({ glob: ['!test'] })).toBe(true)
  })

  it('should not count what is ignored', () => {
    for (const options of [{ anywhereGlobs: ['!src'] }, { ext: ['!ts'] }, { anywhereGlobs: ['a', '!src'] }]) {
      expect(searchesTooMuch(options), JSON.stringify(options)).toBe(true)
    }
    expect(searchesTooMuch({ anywhereGlobs: ['!src'], ext: ['ts'] })).toBe(false)
    expect(searchesTooMuch({ anywhereGlobs: ['ab', '!src'] })).toBe(false)
  })

  it('should not be too much from two characters of the path, in one term or more', () => {
    expect(searchesTooMuch({ anywhereGlobs: ['ab'] })).toBe(false)
    expect(searchesTooMuch({ anywhereGlobs: ['a', 'b'] })).toBe(false)
    expect(searchesTooMuch({ anywhereGlobs: ['a|b'] })).toBe(false)
  })

  it('should not be too much without terms of the path when another option narrows it', () => {
    for (const options of [
      { contentRegex: ['x'] },
      { regex: ['x'] },
      { ext: ['ts'] },
      { anywhereGlobs: ['!'], ext: ['.md'] },
    ]) {
      expect(searchesTooMuch(options), JSON.stringify(options)).toBe(false)
    }
  })
})

describe(Search.name, () => {
  const dirpath = makeTempDir('Search', { 'guide.md': 'a guide of things', 'README.md': 'nothing here' })
  const guide = `${dirpath}/guide.md`
  const readme = `${dirpath}/README.md`
  afterAll(() => {
    return removeWhenFree(dirpath)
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
      includes: () => {
        return []
      },
      close: () => {},
    }
    return { index, asked }
  }

  it('should not ask the index when the search would find too much', () => {
    const { index, asked } = indexOf([guide, readme])
    expect(new Search(index, () => {}).find({ anywhereGlobs: ['a'] })).toEqual({ pathLiterals: ['a'] })
    expect(asked).toEqual([])
  })

  it('should give the paths of the index, and what the globs wanted are written with, with forward slashes', () => {
    const { index, asked } = indexOf([guide, readme])
    const options = { anywhereGlobs: ['docs\\guide', '!x'], glob: ['*.md'], ext: ['.md'] }
    const found = new Search(index, () => {}).find(options)
    expect(found).toEqual({ pathLiterals: ['docs/guide', '.md'], paths: [guide, readme], content: undefined })
    expect(asked).toEqual([options])
  })

  it('should search nothing for a regex of the path that is none', () => {
    const { index, asked } = indexOf([guide, readme])
    expect(new Search(index, () => {}).find({ regex: ['a('] }).problem).toContain('Invalid regular expression')
    expect(asked).toEqual([])
  })

  it('should give no paths while there is no index', () => {
    const { index } = indexOf(undefined)
    expect(new Search(index, () => {}).find({ anywhereGlobs: ['docs'] })).toEqual({ pathLiterals: ['docs'] })
  })

  it('should search the contents of the paths found for the regexes of the content, and tell as it finds', async () => {
    const { index } = indexOf([guide, readme])
    const onProgress = vi.fn()
    const { content } = new Search(index, onProgress).find({ anywhereGlobs: ['md'], contentRegex: ['guide'] })
    await vi.waitFor(() => {
      return expect(content?.done).toBe(true)
    })
    expect(content).toEqual({ matches: [guide], searched: 2, tooSlow: 0, total: 2, done: true })
    expect(onProgress).toHaveBeenCalled()
  })

  it('should find the files that every regex matches, in the case written unless with /i', async () => {
    const { index } = indexOf([guide, readme])
    const search = new Search(index, () => {})
    const anyCase = search.find({ contentRegex: ['a', '^(a|no)\\w*\\s', '/THINGS$/i'] }).content
    await vi.waitFor(() => {
      return expect(anyCase?.done).toBe(true)
    })
    expect(anyCase?.matches).toEqual([guide])

    const cased = search.find({ contentRegex: ['THINGS$'] }).content
    await vi.waitFor(() => {
      return expect(cased?.done).toBe(true)
    })
    expect(cased?.matches).toEqual([])
  })

  it('should not search the content of a file larger than the options say', async () => {
    const { index } = indexOf([guide, readme])
    const { content } = new Search(index, () => {}).find({ contentRegex: ['guide'], contentSearchMaxSizeMb: 0 })
    await vi.waitFor(() => {
      return expect(content?.done).toBe(true)
    })
    expect(content).toMatchObject({ matches: [], searched: 2 })
  })

  it('should not search the contents when no term of the content is left', () => {
    const { index } = indexOf([guide, readme])
    const found = new Search(index, () => {}).find({ anywhereGlobs: ['md'], contentRegex: ['|'] })
    expect(found).toEqual({ pathLiterals: ['md'], paths: [guide, readme] })
  })

  it('should say what is wrong with a regex that is none, and not ask the index', () => {
    const { index, asked } = indexOf([guide, readme])
    expect(new Search(index, () => {}).find({ anywhereGlobs: ['md'], contentRegex: ['a('] })).toEqual({
      pathLiterals: ['md'],
      problem: 'SyntaxError: Invalid regular expression: /a(/m: Unterminated group',
    })
    expect(asked).toEqual([])
  })

  it('should stop the search of the contents when the next one starts', async () => {
    const { index } = indexOf([guide, readme])
    const search = new Search(index, () => {})
    const first = search.find({ contentRegex: ['guide'] }).content
    const second = search.find({ contentRegex: ['nothing'] }).content
    await vi.waitFor(() => {
      return expect(second?.done).toBe(true)
    })
    expect(second?.matches).toEqual([readme])
    expect(first).toMatchObject({ matches: [], done: false })
  })

  it('should stop the search of the contents when it is closed', async () => {
    const { index } = indexOf([guide, readme])
    const search = new Search(index, () => {})
    const { content } = search.find({ contentRegex: ['guide'] })
    search.close()
    await new Promise((resolve) => {
      return setTimeout(resolve, 50)
    })
    expect(content).toMatchObject({ matches: [], done: false })
  })
})
