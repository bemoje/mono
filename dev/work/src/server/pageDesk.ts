import type { ApiAnswer } from './apiRoutes'
import type { PullRequestDesk } from './pullRequestDesk'
import type { SitePullRequest } from './siteTypes'
import { Worker } from 'node:worker_threads'
import { secondsToMs } from '@bemoje/date/secondsToMs'
import { toError } from '@bemoje/fn/toError'

// Longer than the page waits for an answer: a thread that takes this long hangs
const ANSWER_WITHIN_MS = secondsToMs(30)
const THREAD_FILE = new URL('./pageWorker.ts', import.meta.url)

/** What the server asks the thread of the pages. */
export type PageAsk = {
  readonly id: number
  readonly path: string
  readonly query: readonly (readonly [string, string])[]
  /** What is known of the pull requests, by work. */
  readonly pullRequests: Readonly<Record<string, SitePullRequest>>
}

/** What that thread says: an answer, with the works whose pull request it showed, or that a worktree changed. */
export type PageSaid =
  | { readonly kind: 'changed' }
  | {
      readonly kind: 'answer'
      readonly id: number
      readonly answer: ApiAnswer
      readonly wanted: readonly string[]
    }

/** The answers that read much, made in a thread of their own, so that the server answers others meanwhile. */
export type PageDesk = {
  /** Rejects when the thread ends or hangs before it answered, and once the desk is closed. */
  readonly ask: (path: string, query: URLSearchParams) => Promise<ApiAnswer>
  /** Another text once a worktree an answer read has changed. */
  readonly mark: () => string
  readonly close: () => Promise<void>
}

type Waiting = { readonly resolve: (answer: ApiAnswer) => void; readonly reject: (error: Error) => void }

/**
 * Starts the thread at once, so that the first page asked for waits less. One that dies, or hangs and is ended, is
 * started anew when asked.
 */
export function pageDeskOf(
  mainCheckout: string,
  pullRequests: Pick<PullRequestDesk, 'of' | 'known'>,
  how: {
    /** What the thread runs. */
    readonly threadFile?: URL
    readonly answerWithinMs?: number
  } = {}
): PageDesk {
  const { threadFile = THREAD_FILE, answerWithinMs = ANSWER_WITHIN_MS } = how
  const waiting = new Map<number, Waiting>()
  let worker: Worker | undefined
  let isClosed = false
  let asked = 0
  let changes = 0
  // Of a thread let go before, nothing waits any more
  const letGo = (ended: Worker | undefined, error: Error) => {
    if (worker !== ended) {
      return
    }
    worker = undefined
    for (const one of waiting.values()) {
      one.reject(error)
    }
    waiting.clear()
  }
  const hear = (said: PageSaid) => {
    if (said.kind === 'changed') {
      changes += 1
      return
    }
    // Asked behind the answer, which none waits for
    for (const handle of said.wanted) {
      pullRequests.of(handle, Date.now())
    }
    waiting.get(said.id)?.resolve(said.answer)
    waiting.delete(said.id)
  }
  const start = () => {
    // Its code is TypeScript, which tsx reads there as it does here
    const started = new Worker(threadFile, { workerData: { mainCheckout }, execArgv: ['--import', 'tsx'] })
    started.on('message', hear)
    started.on('error', (error) => {
      letGo(started, toError(error))
    })
    started.on('exit', () => {
      letGo(started, new Error('the thread of the pages ended'))
    })
    started.unref()
    return started
  }
  worker = start()
  return {
    ask: async (path, query) => {
      if (isClosed) {
        throw new Error('the server is stopping')
      }
      const asking = (worker ??= start())
      const id = ++asked
      const answer = new Promise<ApiAnswer>((resolve, reject) => {
        waiting.set(id, { resolve, reject })
      })
      const message: PageAsk = { id, path, query: [...query], pullRequests: pullRequests.known() }
      asking.postMessage(message)
      const timer = setTimeout(() => {
        letGo(asking, new Error(`the page was not made in ${answerWithinMs / secondsToMs(1)} s`))
        void asking.terminate()
      }, answerWithinMs)
      try {
        return await answer
      } finally {
        clearTimeout(timer)
      }
    },
    mark: () => {
      return String(changes)
    },
    close: async () => {
      isClosed = true
      const ending = worker
      letGo(ending, new Error('the server is stopping'))
      await ending?.terminate()
    },
  }
}
