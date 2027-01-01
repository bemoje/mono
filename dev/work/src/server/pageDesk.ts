import type { ApiAnswer } from './apiRoutes'
import type { PullRequestDesk } from './pullRequestDesk'
import type { SitePullRequest } from './siteTypes'
import type { PageProcess } from './startPageProcess'
import type { StartPageProcess } from './startPageProcess'
import { secondsToMs } from '@bemoje/date/secondsToMs'
import { startPageProcess } from './startPageProcess'

// Longer than the page waits for an answer: a process that takes longer hangs
const ANSWER_WITHIN_MS = secondsToMs(30)

/** What the server asks the process of the pages. */
export type PageAsk = {
  readonly id: number
  readonly path: string
  readonly query: readonly (readonly [string, string])[]
  /** What is known of the pull requests, by work. */
  readonly pullRequests: Readonly<Record<string, SitePullRequest>>
}

/** What that process says: an answer, with the works whose pull request it showed, or that a worktree changed. */
export type PageSaid =
  | { readonly kind: 'changed' }
  | {
      readonly kind: 'answer'
      readonly id: number
      readonly answer: ApiAnswer
      readonly wanted: readonly string[]
    }

/** The answers that read much, made in a process of its own, so that the server answers others meanwhile. */
export type PageDesk = {
  /** Rejects when the process ends or hangs before it answered, and once the desk is closed. */
  readonly ask: (path: string, query: URLSearchParams) => Promise<ApiAnswer>
  /** Another text once a worktree an answer read has changed. */
  readonly mark: () => string
  readonly close: () => Promise<void>
}

type Waiting = { readonly resolve: (answer: ApiAnswer) => void; readonly reject: (error: Error) => void }

/**
 * Starts the process at once, so that the first page asked for waits less. One that dies, or hangs and is ended, is
 * started anew when asked.
 */
export function pageDeskOf(
  mainCheckout: string,
  pullRequests: Pick<PullRequestDesk, 'of' | 'known'>,
  how: { readonly startProcess?: StartPageProcess; readonly answerWithinMs?: number } = {}
): PageDesk {
  const { startProcess = startPageProcess, answerWithinMs = ANSWER_WITHIN_MS } = how
  const waiting = new Map<number, Waiting>()
  let pages: PageProcess | undefined
  let isClosed = false
  let asked = 0
  let changes = 0
  // Of a process let go before, nothing waits any more
  const letGo = (ended: PageProcess | undefined, error: Error) => {
    if (pages !== ended) {
      return
    }
    pages = undefined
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
  const start = (): PageProcess => {
    const started = startProcess(mainCheckout, {
      said: hear,
      ended: () => {
        letGo(started, new Error('the process of the pages ended'))
      },
    })
    return started
  }
  pages = start()
  return {
    ask: async (path, query) => {
      if (isClosed) {
        throw new Error('the server is stopping')
      }
      const asking = (pages ??= start())
      const id = ++asked
      const answer = new Promise<ApiAnswer>((resolve, reject) => {
        waiting.set(id, { resolve, reject })
      })
      asking.ask({ id, path, query: [...query], pullRequests: pullRequests.known() })
      const timer = setTimeout(() => {
        letGo(asking, new Error(`the page was not made in ${answerWithinMs / secondsToMs(1)} s`))
        void asking.end()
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
      const ending = pages
      letGo(ending, new Error('the server is stopping'))
      await ending?.end()
    },
  }
}
