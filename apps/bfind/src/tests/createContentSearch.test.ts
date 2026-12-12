import type { ContentSearchProgress } from '../actions/search/content/createContentSearch'
import { afterAll } from 'vitest'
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
    expect(await matchesOf(search.start(ALL, ['usememo']))).toEqual(['guide.md', 'hook.ts'])
    expect(await matchesOf(search.start(ALL, ['SEME']))).toEqual(['guide.md', 'hook.ts'])
  })

  it('should find the files that have every term, each by any of its alternatives', async () => {
    const search = createContentSearch(1, () => {})
    expect(await matchesOf(search.start(ALL, ['usememo', 'things']))).toEqual(['guide.md'])
    expect(await matchesOf(search.start(ALL, ['class|things', '|']))).toEqual(['guide.md', 'hook.ts'])
    expect(await matchesOf(search.start(ALL, ['zzz']))).toEqual([])
  })

  it('should not find a term across two words', async () => {
    const search = createContentSearch(1, () => {})
    expect(await matchesOf(search.start(ALL, ['guideto']))).toEqual([])
  })

  it('should count every file as searched, and not match one that is too large, binary or not there', async () => {
    const progress = createContentSearch(1, () => {}).start([...ALL, file('Makefile'), file('photo.png')], [])
    // Without terms, every file that is searched matches: one without an extension too, but not one of an image
    expect(await matchesOf(progress)).toEqual(['Makefile', 'empty.txt', 'guide.md', 'hook.ts'])
    expect(progress).toMatchObject({ searched: 8, total: 8, done: true })
  })

  it('should be done at once for no files, and for files it has read before', async () => {
    const search = createContentSearch(1, () => {})
    expect(search.start([], ['x'])).toEqual({ matches: [], searched: 0, total: 0, done: true })
    const first = search.start(ALL, ['usememo'])
    expect(first.done).toBe(false)
    await matchesOf(first)
    const again = search.start(ALL, ['class'])
    expect(again).toEqual({ matches: [file('hook.ts')], searched: 6, total: 6, done: true })
  })

  it('should find anew when the terms no longer narrow those searched before', async () => {
    const search = createContentSearch(1, () => {})
    expect(await matchesOf(search.start(ALL, ['usem']))).toEqual(['guide.md', 'hook.ts'])
    expect(await matchesOf(search.start(ALL, ['usememo', 'guide']))).toEqual(['guide.md'])
    expect(await matchesOf(search.start(ALL, ['class']))).toEqual(['hook.ts'])
    expect(await matchesOf(search.start(ALL, ['use']))).toEqual(['guide.md', 'hook.ts'])
  })

  it('should tell when it is done', async () => {
    const onProgress = vi.fn()
    await matchesOf(createContentSearch(1, onProgress).start(ALL, ['usememo']))
    expect(onProgress).toHaveBeenCalled()
  })

  it('should not go on, nor tell, once it is stopped', async () => {
    const onProgress = vi.fn()
    const search = createContentSearch(1, onProgress)
    const progress = search.start(ALL, ['usememo'])
    search.stop()
    await new Promise((resolve) => {
      return setTimeout(resolve, 50)
    })
    expect(progress).toMatchObject({ matches: [], done: false })
    expect(onProgress).not.toHaveBeenCalled()
  })

  it('should stop a search when the next one starts', async () => {
    const search = createContentSearch(1, () => {})
    const first = search.start(ALL, ['usememo'])
    const second = search.start(ALL, ['things'])
    expect(await matchesOf(second)).toEqual(['guide.md'])
    expect(first).toMatchObject({ matches: [], done: false })
  })
})
