import type { ContentSearchProgress } from '../actions/search/content/createContentSearch'
import type { ContentTerm } from '../actions/search/content/contentTerms'
import { afterAll } from 'vitest'
import { contentTermsOf } from '../actions/search/content/contentTerms'
import { createContentSearch } from '../actions/search/content/createContentSearch'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { makeTempDir } from './helpers/makeTempDir'
import { vi } from 'vitest'

describe(createContentSearch.name, () => {
  const root = makeTempDir('createContentSearch', {
    'hook.ts': 'export const useMemo = 1\nclass Foo {}\n',
    'guide.md': 'A guide to USEMEMO\nand to things\n',
    'empty.txt': '',
    'large.txt': `useMemo ${'x'.repeat(1024 * 1024)}`,
    'Makefile': 'all:\n',
    'photo.png': 'no zero byte\n',
  })
  fs.writeFileSync(`${root}/binary.bin`, Buffer.from([1, 0, 117, 115, 101, 77, 101, 109, 111]))
  const file = (name: string) => {
    return `${root}/${name}`
  }
  const ALL = ['hook.ts', 'guide.md', 'empty.txt', 'large.txt', 'binary.bin', 'nosuch.txt'].map(file)
  afterAll(() => {
    return fs.rmSync(root, { recursive: true, force: true })
  })

  /** The terms as they are written after `-f`. */
  function written(...terms: string[]): ContentTerm[] {
    return contentTermsOf({ file: terms })
  }

  /** The terms as they are written after `-x`. */
  function regexes(...patterns: string[]): ContentTerm[] {
    return contentTermsOf({ regex: patterns })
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

  /** The names of the matches of a search, once it is done. */
  async function matchesOf(progress: ContentSearchProgress): Promise<string[]> {
    await vi.waitFor(() => {
      return expect(progress.done).toBe(true)
    })
    return progress.matches
      .map((fspath) => {
        return fspath.slice(root.length + 1)
      })
      .sort()
  }

  it('should find the files whose text has the term, in any case and as a part of a word', async () => {
    const search = createContentSearch(1, () => {})
    expect(await matchesOf(search.start(ALL, written('usememo')))).toEqual(['guide.md', 'hook.ts'])
    expect(await matchesOf(search.start(ALL, written('SEME')))).toEqual(['guide.md', 'hook.ts'])
  })

  it('should find the files that have every term, each by any of its alternatives', async () => {
    const search = createContentSearch(1, () => {})
    expect(await matchesOf(search.start(ALL, written('usememo', 'things')))).toEqual(['guide.md'])
    expect(await matchesOf(search.start(ALL, written('class|things', '|')))).toEqual(['guide.md', 'hook.ts'])
    expect(await matchesOf(search.start(ALL, written('zzz')))).toEqual([])
  })

  it('should not find a term across two words', async () => {
    const search = createContentSearch(1, () => {})
    expect(await matchesOf(search.start(ALL, written('guideto')))).toEqual([])
  })

  it('should find the files that a regex matches, in any case, with ^ and $ as the ends of a line', async () => {
    const search = createContentSearch(1, () => {})
    expect(await matchesOf(search.start(ALL, regexes('^class\\s+\\w+')))).toEqual(['hook.ts'])
    expect(await matchesOf(search.start(ALL, regexes('usememo$')))).toEqual(['guide.md'])
    expect(await matchesOf(search.start(ALL, regexes('use(memo|state)', 'to\\b')))).toEqual(['guide.md'])
    // As written, not as a regex
    expect(await matchesOf(search.start(ALL, written('use(memo|state)')))).toEqual([])
    expect(await matchesOf(search.start(ALL, written('{}')))).toEqual(['hook.ts'])
  })

  it('should count every file as searched, and not match one that is too large, binary or not there', async () => {
    const paths = [...ALL, file('Makefile'), file('photo.png')]
    const progress = createContentSearch(1, () => {}).start(paths, regexes('^'))
    // Every file that is searched matches: one without an extension too, but not one of an image
    expect(await matchesOf(progress)).toEqual(['Makefile', 'empty.txt', 'guide.md', 'hook.ts'])
    expect(progress).toMatchObject({ searched: 8, total: 8, done: true })
  })

  it('should match every file without reading it when there are no terms', () => {
    const progress = createContentSearch(1, () => {}).start(ALL, written('|'))
    expect(progress).toEqual({ matches: ALL, searched: 6, total: 6, done: true })
  })

  it('should be done at once for no files, and for files it has read before', async () => {
    const search = createContentSearch(1, () => {})
    expect(search.start([], written('x'))).toEqual({ matches: [], searched: 0, total: 0, done: true })
    const first = search.start(ALL, written('usememo'))
    expect(first.done).toBe(false)
    await matchesOf(first)
    const again = search.start(ALL, written('class'))
    expect(again).toEqual({ matches: [file('hook.ts')], searched: 6, total: 6, done: true })
  })

  it('should find anew when the terms no longer narrow those searched before', async () => {
    const search = createContentSearch(1, () => {})
    expect(await matchesOf(search.start(ALL, written('usem')))).toEqual(['guide.md', 'hook.ts'])
    expect(await matchesOf(search.start(ALL, written('usememo', 'guide')))).toEqual(['guide.md'])
    expect(await matchesOf(search.start(ALL, written('class')))).toEqual(['hook.ts'])
    expect(await matchesOf(search.start(ALL, written('use')))).toEqual(['guide.md', 'hook.ts'])
  })

  it('should not search a file again for a term that the search before had too', async () => {
    const search = createContentSearch(1, () => {})
    const [useMemo] = counted(written('usememo'))
    await matchesOf(search.start(ALL, [useMemo]))
    expect(searchesOf([useMemo])).toEqual([3])

    // Only the two files that have the first term are searched for the second
    const second = counted([...written('usememo'), ...regexes('things')])
    expect(await matchesOf(search.start(ALL, second))).toEqual(['guide.md'])
    expect(searchesOf([useMemo, ...second])).toEqual([3, 0, 2])
  })

  it('should not search a file that did not have a term for one that narrows it, unless either is a regex', async () => {
    const search = createContentSearch(1, () => {})
    await matchesOf(search.start(ALL, written('usem|class')))
    const narrower = counted(written('USEME|classes'))
    expect(await matchesOf(search.start(ALL, narrower))).toEqual(['guide.md', 'hook.ts'])
    expect(searchesOf(narrower)).toEqual([2])

    const regex = counted(regexes('usemem'))
    await matchesOf(search.start(ALL, regex))
    const afterRegex = counted(written('usememo'))
    await matchesOf(search.start(ALL, afterRegex))
    expect(searchesOf([...regex, ...afterRegex])).toEqual([3, 3])
  })

  it('should forget what it knew of a term that the next search does not have', async () => {
    const search = createContentSearch(1, () => {})
    await matchesOf(search.start(ALL, written('usememo')))
    await matchesOf(search.start(ALL, written('things')))
    const again = counted(written('usememo'))
    expect(await matchesOf(search.start(ALL, again))).toEqual(['guide.md', 'hook.ts'])
    expect(searchesOf(again)).toEqual([3])
  })

  it('should search for a term once when it is given twice', async () => {
    const twice = counted(written('usememo', 'usememo'))
    expect(await matchesOf(createContentSearch(1, () => {}).start(ALL, twice))).toEqual(['guide.md', 'hook.ts'])
    expect(searchesOf(twice)).toEqual([3, 0])
  })

  it('should tell when it is done', async () => {
    const onProgress = vi.fn()
    await matchesOf(createContentSearch(1, onProgress).start(ALL, written('usememo')))
    expect(onProgress).toHaveBeenCalled()
  })

  it('should not go on, nor tell, once it is stopped', async () => {
    const onProgress = vi.fn()
    const search = createContentSearch(1, onProgress)
    const progress = search.start(ALL, written('usememo'))
    search.stop()
    await new Promise((resolve) => {
      return setTimeout(resolve, 50)
    })
    expect(progress).toMatchObject({ matches: [], done: false })
    expect(onProgress).not.toHaveBeenCalled()
  })

  it('should stop a search when the next one starts', async () => {
    const search = createContentSearch(1, () => {})
    const first = search.start(ALL, written('usememo'))
    const second = search.start(ALL, written('things'))
    expect(await matchesOf(second)).toEqual(['guide.md'])
    expect(first).toMatchObject({ matches: [], done: false })
  })
})
