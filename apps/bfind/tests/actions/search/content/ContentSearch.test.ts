import { ContentSearch } from '../../../../src/actions/search/content/ContentSearch'
import type { ContentSearchProgress } from '../../../../src/actions/search/content/ContentSearch'
import type { ContentTerm } from '../../../../src/actions/search/content/contentTerms'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { contentTermsOf } from '../../../../src/actions/search/content/contentTerms'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { makeTempDir } from '../../../helpers/makeTempDir'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

/** The most that a search is waited for: only for one that is never done, as a busy machine may hold any up. */
const DONE_LIMIT_MS = 30_000
/** No file is given up in it, however busy the machine is: of the real clock, which node:vm stops a regex by. */
const NO_FILE_LIMIT_MS = 60_000
/** Gives up a regex that takes minutes, and no other file: the machine may hold up a search for less than this. */
const FILE_LIMIT_MS = 1000

describe(ContentSearch.name, { timeout: 2 * DONE_LIMIT_MS }, () => {
  const root = makeTempDir('ContentSearch', {
    'hook.ts': 'export const useMemo = 1\nclass Foo {}\n',
    'guide.md': 'A guide to USEMEMO\nand to things\n',
    'empty.txt': '',
    'large.txt': `useMemo ${'x'.repeat(1024 * 1024)}`,
    'Makefile': 'all:\n',
    'photo.png': 'no zero byte\n',
    ...Object.fromEntries(
      Array.from({ length: 30 }, (_, i) => {
        return [`many/${i}.txt`, `${'a'.repeat(18)}b`]
      })
    ),
    // A regex that backtracks takes minutes in it
    'slow.txt': `slow ${'a'.repeat(40)}b\n`,
  })
  fs.writeFileSync(`${root}/binary.bin`, Buffer.from([1, 0, 117, 115, 101, 77, 101, 109, 111]))
  const file = (name: string) => {
    return `${root}/${name}`
  }
  const ALL = ['hook.ts', 'guide.md', 'empty.txt', 'large.txt', 'binary.bin', 'nosuch.txt'].map(file)
  afterAll(() => {
    return removeWhenFree(root)
  })

  // The clock that ends a slice of time stands still, unless a test lets it go on (`takingMs`)
  let now = 0
  beforeEach(() => {
    vi.spyOn(Date, 'now').mockImplementation(() => {
      return now
    })
  })
  afterEach(() => {
    return vi.restoreAllMocks()
  })

  function newSearch(onProgress = () => {}, fileLimitMs = NO_FILE_LIMIT_MS): ContentSearch {
    return new ContentSearch(1, onProgress, fileLimitMs)
  }

  /** The terms as they are written after `-x`. */
  function termsOf(...patterns: string[]): ContentTerm[] {
    return contentTermsOf({ contentRegex: patterns })
  }

  /** How many files each of the terms was searched for. */
  function searchesOf(terms: ContentTerm[]): number[] {
    return terms.map(({ regex }) => {
      return vi.mocked(regex.test).mock.calls.length
    })
  }

  /** The terms, which count the files they are searched for (`searchesOf`). */
  function counted(terms: ContentTerm[]): ContentTerm[] {
    for (const { regex } of terms) {
      vi.spyOn(regex, 'test')
    }
    return terms
  }

  /** The terms, each of which takes the milliseconds in a file, by the clock of the test. */
  function takingMs(ms: number, terms: ContentTerm[]): ContentTerm[] {
    for (const { regex } of terms) {
      const isIn = regex.test.bind(regex)
      vi.spyOn(regex, 'test').mockImplementation((text) => {
        now += ms
        return isIn(text)
      })
    }
    return terms
  }

  /** The names of the matches of a search, once it is done. */
  async function matchesOf(progress: ContentSearchProgress): Promise<string[]> {
    await vi.waitFor(() => {
      return expect(progress.done).toBe(true)
    }, DONE_LIMIT_MS)
    return progress.matches
      .map((fspath) => {
        return fspath.slice(root.length + 1)
      })
      .sort()
  }

  it('should find the files whose text has the term, as a part of a word, in the case written unless /i', async () => {
    const search = newSearch()
    expect(await matchesOf(search.start(ALL, termsOf('useMemo')))).toEqual(['hook.ts'])
    expect(await matchesOf(search.start(ALL, termsOf('/usememo/i')))).toEqual(['guide.md', 'hook.ts'])
    expect(await matchesOf(search.start(ALL, termsOf('/SEME/i')))).toEqual(['guide.md', 'hook.ts'])
  })

  it('should find the files that have every term, each by any of its alternatives', async () => {
    const search = newSearch()
    expect(await matchesOf(search.start(ALL, termsOf('/usememo/i', 'things')))).toEqual(['guide.md'])
    expect(await matchesOf(search.start(ALL, termsOf('class|things', '|')))).toEqual(['guide.md', 'hook.ts'])
    expect(await matchesOf(search.start(ALL, termsOf('zzz')))).toEqual([])
  })

  it('should not find a term across two words', async () => {
    const search = newSearch()
    expect(await matchesOf(search.start(ALL, termsOf('guideto')))).toEqual([])
  })

  it('should find the files that a regex matches, with ^ and $ as the ends of a line', async () => {
    const search = newSearch()
    expect(await matchesOf(search.start(ALL, termsOf('^class\\s+\\w+')))).toEqual(['hook.ts'])
    expect(await matchesOf(search.start(ALL, termsOf('USEMEMO$')))).toEqual(['guide.md'])
    expect(await matchesOf(search.start(ALL, termsOf('/use(memo|state)/i', 'to\\b')))).toEqual(['guide.md'])
    expect(await matchesOf(search.start(ALL, termsOf('\\{\\}')))).toEqual(['hook.ts'])
  })

  it('should count every file as searched, and not match one that is too large, binary or not there', async () => {
    const paths = [...ALL, file('Makefile'), file('photo.png')]
    const progress = newSearch().start(paths, termsOf('^'))
    // Every file that is searched matches: one without an extension too, but not one of an image
    expect(await matchesOf(progress)).toEqual(['Makefile', 'empty.txt', 'guide.md', 'hook.ts'])
    expect(progress).toMatchObject({ searched: 8, total: 8, done: true })
  })

  it('should match every file without reading it when there are no terms', () => {
    const progress = newSearch().start(ALL, termsOf('|'))
    expect(progress).toEqual({ matches: ALL, searched: 6, tooSlow: 0, total: 6, done: true })
  })

  it('should be done at once for no files, and for files it has read before', async () => {
    const search = newSearch()
    expect(search.start([], termsOf('x'))).toEqual({ matches: [], searched: 0, tooSlow: 0, total: 0, done: true })
    const first = search.start(ALL, termsOf('useMemo'))
    expect(first.done).toBe(false)
    await matchesOf(first)
    const again = search.start(ALL, termsOf('class'))
    expect(again).toEqual({ matches: [file('hook.ts')], searched: 6, tooSlow: 0, total: 6, done: true })
  })

  it('should find anew when the terms no longer narrow those searched before', async () => {
    const search = newSearch()
    expect(await matchesOf(search.start(ALL, termsOf('/usem/i')))).toEqual(['guide.md', 'hook.ts'])
    expect(await matchesOf(search.start(ALL, termsOf('/usememo/i', 'guide')))).toEqual(['guide.md'])
    expect(await matchesOf(search.start(ALL, termsOf('class')))).toEqual(['hook.ts'])
    expect(await matchesOf(search.start(ALL, termsOf('/use/i')))).toEqual(['guide.md', 'hook.ts'])
  })

  it('should not search a file again for a term that the search before had too', async () => {
    const search = newSearch()
    const [useMemo] = counted(termsOf('/usememo/i'))
    await matchesOf(search.start(ALL, [useMemo]))
    expect(searchesOf([useMemo])).toEqual([3])

    // Only the two files that have the first term are searched for the second
    const second = counted(termsOf('/usememo/i', 'things$'))
    expect(await matchesOf(search.start(ALL, second))).toEqual(['guide.md'])
    expect(searchesOf([useMemo, ...second])).toEqual([3, 0, 2])
  })

  it('should not search a file that did not have a term for one that narrows it, unless either has operators', async () => {
    const search = newSearch()
    await matchesOf(search.start(ALL, termsOf('/usem|class/i')))
    const narrower = counted(termsOf('/USEME|classes/i'))
    expect(await matchesOf(search.start(ALL, narrower))).toEqual(['guide.md', 'hook.ts'])
    expect(searchesOf(narrower)).toEqual([2])

    const regex = counted(termsOf('/usemem./i'))
    await matchesOf(search.start(ALL, regex))
    const afterRegex = counted(termsOf('/usememo/i'))
    await matchesOf(search.start(ALL, afterRegex))
    expect(searchesOf([...regex, ...afterRegex])).toEqual([3, 3])
  })

  it('should not take a term in any case for the same term in its case', async () => {
    const search = newSearch()
    expect(await matchesOf(search.start(ALL, termsOf('/useMemo/i')))).toEqual(['guide.md', 'hook.ts'])
    expect(await matchesOf(search.start(ALL, termsOf('useMemo')))).toEqual(['hook.ts'])
    expect(await matchesOf(search.start(ALL, termsOf('/useMemo/i')))).toEqual(['guide.md', 'hook.ts'])
    expect(await matchesOf(search.start(ALL, termsOf('/useMemo/i', 'useMemo')))).toEqual(['hook.ts'])
  })

  it('should not search a file that did not have a term in any case for one that narrows it in its case', async () => {
    const search = newSearch()
    await matchesOf(search.start(ALL, termsOf('/usem/i')))
    const cased = counted(termsOf('useMe'))
    expect(await matchesOf(search.start(ALL, cased))).toEqual(['hook.ts'])
    expect(searchesOf(cased)).toEqual([2])

    // The other way, a file that did not have it in that case may have it in another
    const anyCase = counted(termsOf('/useMe/i'))
    expect(await matchesOf(search.start(ALL, anyCase))).toEqual(['guide.md', 'hook.ts'])
    expect(searchesOf(anyCase)).toEqual([3])
  })

  it('should forget what it knew of a term that the next search does not have', async () => {
    const search = newSearch()
    await matchesOf(search.start(ALL, termsOf('/usememo/i')))
    await matchesOf(search.start(ALL, termsOf('things')))
    const again = counted(termsOf('/usememo/i'))
    expect(await matchesOf(search.start(ALL, again))).toEqual(['guide.md', 'hook.ts'])
    expect(searchesOf(again)).toEqual([3])
  })

  it('should search for a term once when it is given twice', async () => {
    const twice = counted(termsOf('/usememo/i', '/usememo/i'))
    expect(await matchesOf(newSearch().start(ALL, twice))).toEqual(['guide.md', 'hook.ts'])
    expect(searchesOf(twice)).toEqual([3, 0])
  })

  describe('a file whose search takes longer than the limit', () => {
    const paths = [...ALL, file('slow.txt')]
    /** A regex that backtracks in slow.txt, and matches hook.ts. */
    const BACKTRACKING = '(a+)+$|^class'

    it('should be given up and counted, and not hold up the other files', async () => {
      const search = newSearch(() => {}, FILE_LIMIT_MS)
      const progress = search.start(paths, termsOf(BACKTRACKING))
      expect(await matchesOf(progress)).toEqual(['hook.ts'])
      expect(progress).toMatchObject({ searched: 7, tooSlow: 1, total: 7, done: true })
    })

    it('should not be searched again for the same term, and still be counted as given up', async () => {
      const search = newSearch(() => {}, FILE_LIMIT_MS)
      const backtracking = counted(termsOf(BACKTRACKING))
      await matchesOf(search.start(paths, backtracking))
      const searchedBefore = searchesOf(backtracking)
      const again = search.start(paths, [...termsOf(BACKTRACKING), ...termsOf('slow')])
      expect(again).toMatchObject({ matches: [], searched: 7, tooSlow: 1, done: true })
      expect(searchesOf(backtracking)).toEqual(searchedBefore)
    })

    it('should not be counted as given up when it is known not to have another term', async () => {
      const search = newSearch(() => {}, FILE_LIMIT_MS)
      await matchesOf(search.start(paths, [...termsOf('class'), ...termsOf(BACKTRACKING)]))
      const again = search.start(paths, [...termsOf('class'), ...termsOf(BACKTRACKING)])
      expect(again).toMatchObject({ matches: [file('hook.ts')], tooSlow: 0, done: true })
    })

    it('should be searched to the end by a term that is not slow in it', async () => {
      const search = newSearch(() => {}, FILE_LIMIT_MS)
      expect(await matchesOf(search.start(paths, termsOf('slow', 'aab')))).toEqual(['slow.txt'])
    })
  })

  describe('files read before that take longer to search than a slice of time', () => {
    const many = Array.from({ length: 30 }, (_, i) => {
      return file(`many/${i}.txt`)
    })
    /** A slice of 20 ms has some of the files, and not all. */
    const slow = () => {
      return takingMs(5, termsOf('a$'))
    }

    it('should be searched a slice at a go, and tell when all are searched', async () => {
      const onProgress = vi.fn()
      const search = newSearch(onProgress)
      await matchesOf(search.start(many, termsOf('a')))
      onProgress.mockClear()
      const again = search.start(many, slow())
      expect(again.done).toBe(false)
      expect(again.searched).toBeGreaterThan(0)
      expect(onProgress).not.toHaveBeenCalled()
      expect(await matchesOf(again)).toEqual([])
      expect(again).toMatchObject({ searched: 30, tooSlow: 0 })
      expect(onProgress).toHaveBeenCalled()
    })

    it('should not be searched on once the search is stopped', async () => {
      const search = newSearch()
      await matchesOf(search.start(many, termsOf('a')))
      const again = search.start(many, slow())
      const { searched } = again
      search.stop()
      await new Promise((resolve) => {
        return setTimeout(resolve, 50)
      })
      expect(again).toMatchObject({ searched, done: false })
    })
  })

  it('should tell when it is done', async () => {
    const onProgress = vi.fn()
    await matchesOf(newSearch(onProgress).start(ALL, termsOf('usememo')))
    expect(onProgress).toHaveBeenCalled()
  })

  it('should not go on, nor tell, once it is stopped', async () => {
    const onProgress = vi.fn()
    const search = newSearch(onProgress)
    const progress = search.start(ALL, termsOf('usememo'))
    search.stop()
    await new Promise((resolve) => {
      return setTimeout(resolve, 50)
    })
    expect(progress).toMatchObject({ matches: [], done: false })
    expect(onProgress).not.toHaveBeenCalled()
  })

  it('should stop a search when the next one starts', async () => {
    const search = newSearch()
    const first = search.start(ALL, termsOf('usememo'))
    const second = search.start(ALL, termsOf('things'))
    expect(await matchesOf(second)).toEqual(['guide.md'])
    expect(first).toMatchObject({ matches: [], done: false })
  })

  it('should leave out the files that a negated term matches', async () => {
    const search = newSearch()
    expect(await matchesOf(search.start(ALL, termsOf('/usememo/i', '!things')))).toEqual(['hook.ts'])
    expect(await matchesOf(search.start(ALL, termsOf('/usememo/i', '!/GUIDE|class/i')))).toEqual([])
  })

  it('should match the files that have every term and no negated one', async () => {
    const search = newSearch()
    const progress = search.start(ALL, termsOf('/usememo/i', 'class', '!things', '!zzz'))
    expect(await matchesOf(progress)).toEqual(['hook.ts'])
    expect(progress).toMatchObject({ searched: ALL.length, total: ALL.length })
  })

  it('should match every file that is read and that no negated term matches, without other terms', async () => {
    const search = newSearch()
    expect(await matchesOf(search.start(ALL, termsOf('!useMemo')))).toEqual(['empty.txt', 'guide.md'])
    expect(await matchesOf(search.start(ALL, termsOf('!zzz')))).toEqual(['empty.txt', 'guide.md', 'hook.ts'])
  })

  it('should not match a file that is not read, with negated terms only', async () => {
    const unread = ['large.txt', 'binary.bin', 'nosuch.txt', 'photo.png'].map(file)
    const search = newSearch()
    const progress = search.start(unread, termsOf('!zzz'))
    expect(await matchesOf(progress)).toEqual([])
    expect(progress).toMatchObject({ searched: unread.length, tooSlow: 0 })
    // Nor when it is known by now that the file is not read
    expect(await matchesOf(search.start(unread, termsOf('!yyy')))).toEqual([])
  })

  it('should search again with what it knows of a regex when the term becomes negated, or is both', async () => {
    const search = newSearch()
    const things = counted(termsOf('things'))
    expect(await matchesOf(search.start(ALL, things))).toEqual(['guide.md'])
    const searchedBefore = searchesOf(things)
    const negated = search.start(ALL, termsOf('!things'))
    expect(negated.done).toBe(true)
    expect(await matchesOf(negated)).toEqual(['empty.txt', 'hook.ts'])
    const both = search.start(ALL, termsOf('things', '!things'))
    expect(both.done).toBe(true)
    expect(await matchesOf(both)).toEqual([])
    expect(await matchesOf(search.start(ALL, termsOf('things')))).toEqual(['guide.md'])
    expect(searchesOf(things)).toEqual(searchedBefore)
  })

  it('should give up a file in which a negated regex takes too long', async () => {
    const search = newSearch(() => {}, FILE_LIMIT_MS)
    const paths = [file('slow.txt'), file('hook.ts')]
    const progress = search.start(paths, termsOf('!(a+)+$'))
    expect(await matchesOf(progress)).toEqual(['hook.ts'])
    expect(progress).toMatchObject({ searched: 2, tooSlow: 1, total: 2 })
  })

  describe('the places of the matches', () => {
    const placed = makeTempDir('ContentSearchPlaces', {
      'a.ts': 'const a = 1\r\n\tfoo(\r\n  bar)\r\n',
      'b.ts': '\u{FEFF}foo',
      'c.ts': 'nothing',
    })
    const [A, B, C] = ['a.ts', 'b.ts', 'c.ts'].map((name) => {
      return `${placed}/${name}`
    })
    afterAll(() => {
      return removeWhenFree(placed)
    })

    /** The terms with line numbers, as they are written after `-t`. */
    function placedTerms(...patterns: string[]): ContentTerm[] {
      return contentTermsOf({ contentRegex: patterns, lineNumbers: true })
    }

    /** The places of the matches of a search of the three files, once it is done. */
    async function placesOf(search: ContentSearch, terms: ContentTerm[]): Promise<Record<string, string>> {
      const progress = search.start([A, B, C], terms)
      await matchesOf(progress)
      expect(progress.places?.size).toBe(progress.matches.length)
      return Object.fromEntries(
        [...(progress.places ?? [])].map(([fspath, place]) => {
          return [fspath.slice(placed.length + 1), place]
        })
      )
    }

    it('should be where the first match of the first term starts, not of the others', async () => {
      expect(await placesOf(newSearch(), placedTerms('foo', 'const|foo'))).toEqual({
        'a.ts': '2:2',
        'b.ts': '1:1',
      })
    })

    it('should take a byte order mark for no part of the text', async () => {
      expect(await placesOf(newSearch(), placedTerms('^foo'))).toEqual({ 'b.ts': '1:1' })
    })

    it('should be the start of a match that spans lines', async () => {
      expect(await placesOf(newSearch(), placedTerms('foo\\(\\s+bar'))).toEqual({ 'a.ts': '2:2' })
    })

    it('should be of the first term that is not negated, and none when every term is', async () => {
      expect(await placesOf(newSearch(), placedTerms('!const', 'foo'))).toEqual({ 'b.ts': '1:1' })
      expect(newSearch().start([C], placedTerms('!foo')).places).toBeUndefined()
    })

    it('should not be told without line numbers', async () => {
      const progress = newSearch().start([A, B, C], termsOf('foo'))
      await matchesOf(progress)
      expect(progress.places).toBeUndefined()
    })

    it('should be the same from what is known as found anew, without the files searched again', async () => {
      const search = newSearch()
      // The regex of the first search is the one that is kept and run
      const first = placedTerms('foo')
      const fresh = await placesOf(search, first)
      const exec = vi.spyOn(first[0].regex, 'exec')
      expect(await placesOf(search, placedTerms('foo'))).toEqual(fresh)
      expect(exec).not.toHaveBeenCalled()
      expect(await placesOf(search, placedTerms('foo', 'const'))).toEqual({ 'a.ts': fresh['a.ts'] })
    })

    it('should be found when line numbers are asked for of what is known already, and again after', async () => {
      const search = newSearch()
      expect(await matchesOf(search.start([A, B, C], termsOf('foo')))).toHaveLength(2)
      expect(await placesOf(search, placedTerms('foo'))).toEqual({ 'a.ts': '2:2', 'b.ts': '1:1' })
      await matchesOf(search.start([A, B, C], termsOf('foo')))
      expect(await placesOf(search, placedTerms('foo'))).toEqual({ 'a.ts': '2:2', 'b.ts': '1:1' })
    })

    it('should be of the term that is first, also when it was not before', async () => {
      const search = newSearch()
      await placesOf(search, placedTerms('const', 'foo'))
      expect(await placesOf(search, placedTerms('foo', 'const'))).toEqual({ 'a.ts': '2:2' })
    })

    it('should stay with the match of a file that changed since it was read, until it is read anew', async () => {
      const search = newSearch()
      const fresh = await placesOf(search, placedTerms('foo'))
      const before = fs.readFileSync(A, 'utf8')
      fs.writeFileSync(A, `\n${before}`)
      try {
        expect(await placesOf(search, placedTerms('foo'))).toEqual(fresh)
        expect(await placesOf(search, placedTerms('foo', 'bar'))).toEqual({ 'a.ts': '2:2' })
        expect(await placesOf(newSearch(), placedTerms('foo'))).toEqual({ ...fresh, 'a.ts': '3:2' })
      } finally {
        fs.writeFileSync(A, before)
      }
    })
  })
})
