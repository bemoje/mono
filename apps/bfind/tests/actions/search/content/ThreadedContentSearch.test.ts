import type { ContentSearchProgress } from '../../../../src/actions/search/content/ContentSearch'
import type { ContentSearchThread } from '../../../../src/actions/search/content/ThreadedContentSearch'
import { ThreadedContentSearch } from '../../../../src/actions/search/content/ThreadedContentSearch'
import { afterAll } from 'vitest'
import { contentSearchInThisThread } from '../../../helpers/contentSearchInThisThread'
import { contentTermsOf } from '../../../../src/actions/search/content/contentTerms'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { makeTempDir } from '../../../helpers/makeTempDir'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

describe(ThreadedContentSearch.name, () => {
  const root = makeTempDir('ThreadedContentSearch', {
    'hook.ts': 'export const useMemo = 1\nclass Foo {}\n',
    'guide.md': 'A guide to USEMEMO\nand to things\n',
    'large.txt': `useMemo ${'x'.repeat(1024 * 1024)}`,
  })
  const [HOOK, GUIDE, LARGE] = ['hook.ts', 'guide.md', 'large.txt'].map((name) => {
    return `${root}/${name}`
  })
  const ALL = [HOOK, GUIDE, LARGE]
  afterAll(() => {
    return removeWhenFree(root)
  })

  /** The threads that were started, each with what it was sent. */
  const threads: { thread: ContentSearchThread; terminate: ReturnType<typeof vi.fn> }[] = []
  function startThread(): ContentSearchThread {
    const thread = contentSearchInThisThread()
    const terminate = vi.fn(thread.terminate)
    threads.push({ thread, terminate })
    return { ...thread, terminate }
  }

  function open(onProgress = () => {}): ThreadedContentSearch {
    threads.length = 0
    return new ThreadedContentSearch(onProgress, startThread)
  }

  async function done(progress: ContentSearchProgress): Promise<ContentSearchProgress> {
    await vi.waitFor(() => {
      return expect(progress.done).toBe(true)
    })
    return progress
  }

  describe(ThreadedContentSearch.prototype.start.name, () => {
    it('should return the progress with nothing found yet, which grows as the thread tells of it', async () => {
      const onProgress = vi.fn()
      const progress = open(onProgress).start(ALL, contentTermsOf({ contentRegex: ['/usememo/i'] }), 1)
      expect(progress).toEqual({ matches: [], searched: 0, tooSlow: 0, total: 3, done: false })
      expect(onProgress).not.toHaveBeenCalled()
      await done(progress)
      expect({ ...progress, matches: [...progress.matches].sort() }).toEqual({
        matches: [GUIDE, HOOK].sort(),
        searched: 3,
        tooSlow: 0,
        total: 3,
        done: true,
      })
      expect(onProgress).toHaveBeenCalled()
    })

    it('should tell of the places of the matches, when a term is placed', async () => {
      const progress = open().start(ALL, contentTermsOf({ contentRegex: ['class'], lineNumbers: true }), 1)
      expect(progress.places).toEqual(new Map())
      expect((await done(progress)).places).toEqual(new Map([[HOOK, '2:1']]))
    })

    it('should search by regexes as they are, sent to the thread', async () => {
      const progress = open().start(ALL, contentTermsOf({ contentRegex: ['^class\\s', 'use\\w+'] }), 1)
      expect((await done(progress)).matches).toEqual([HOOK])
    })

    it('should start no thread before the first search, and one thread for all searches', async () => {
      const search = open()
      expect(threads).toHaveLength(0)
      await done(search.start(ALL, contentTermsOf({ contentRegex: ['/usememo/i'] }), 1))
      await done(search.start(ALL, contentTermsOf({ contentRegex: ['things'] }), 1))
      expect(threads).toHaveLength(1)
    })

    it('should search files of any size without one, and take each size as it is said', async () => {
      const search = open()
      const terms = contentTermsOf({ contentRegex: ['/usememo/i'] })
      const matchesBy = async (maxMB?: number) => {
        return [...(await done(search.start(ALL, terms, maxMB))).matches].sort()
      }
      const small = [GUIDE, HOOK].sort()
      expect(await matchesBy(1)).toEqual(small)
      expect(await matchesBy(2)).toEqual([...ALL].sort())
      expect(await matchesBy(1)).toEqual(small)
      expect(await matchesBy()).toEqual([...ALL].sort())
      expect(threads).toHaveLength(1)
    })

    it('should stop the search before it: only the last grows', async () => {
      const search = open()
      const first = search.start(ALL, contentTermsOf({ contentRegex: ['/usememo/i'] }), 1)
      const second = search.start(ALL, contentTermsOf({ contentRegex: ['things'] }), 1)
      expect((await done(second)).matches).toEqual([GUIDE])
      expect(first).toMatchObject({ matches: [], searched: 0, done: false })
    })
  })

  describe(ThreadedContentSearch.prototype.stop.name, () => {
    it('should stop the search that goes on, and not tell of it', async () => {
      const onProgress = vi.fn()
      const search = open(onProgress)
      const progress = search.start(ALL, contentTermsOf({ contentRegex: ['/usememo/i'] }), 1)
      search.stop()
      await new Promise((resolve) => {
        return setTimeout(resolve, 50)
      })
      expect(progress).toMatchObject({ matches: [], done: false })
      expect(onProgress).not.toHaveBeenCalled()
      expect(threads[0].terminate).not.toHaveBeenCalled()
    })

    it('should do nothing before the first search', () => {
      open().stop()
      expect(threads).toHaveLength(0)
    })
  })

  describe(ThreadedContentSearch.prototype.close.name, () => {
    it('should end the thread, and the search that goes on', async () => {
      const search = open()
      const progress = search.start(ALL, contentTermsOf({ contentRegex: ['/usememo/i'] }), 1)
      search.close()
      expect(threads[0].terminate).toHaveBeenCalledOnce()
      await new Promise((resolve) => {
        return setTimeout(resolve, 50)
      })
      expect(progress).toMatchObject({ matches: [], done: false })
    })

    it('should start a new thread for a search after it', async () => {
      const search = open()
      await done(search.start(ALL, contentTermsOf({ contentRegex: ['/usememo/i'] }), 1))
      search.close()
      const again = await done(search.start(ALL, contentTermsOf({ contentRegex: ['things'] }), 1))
      expect(again.matches).toEqual([GUIDE])
      expect(threads).toHaveLength(2)
    })

    it('should do nothing before the first search', () => {
      open().close()
      expect(threads).toHaveLength(0)
    })
  })
})
