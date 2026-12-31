import type { ApiAnswer } from './apiRoutes'
import type { PullRequestDesk } from './pullRequestDesk'
import type { SitePullRequest } from './siteTypes'
import { Worker } from 'node:worker_threads'
import { toError } from '@bemoje/fn/toError'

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
  readonly ask: (path: string, query: URLSearchParams) => Promise<ApiAnswer>
  /** Another text once a worktree an answer read has changed. */
  readonly mark: () => string
  readonly close: () => Promise<void>
}

type Waiting = { readonly resolve: (answer: ApiAnswer) => void; readonly reject: (error: Error) => void }

/** Starts the thread at once, so that the first page asked for waits less; one that dies is started anew when asked. */
export function pageDeskOf(mainCheckout: string, pullRequests: PullRequestDesk): PageDesk {
  const waiting = new Map<number, Waiting>()
  let worker: Worker | undefined
  let asked = 0
  let changes = 0
  const failAll = (error: Error) => {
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
    const started = new Worker(new URL('./pageWorker.ts', import.meta.url), {
      workerData: { mainCheckout },
      execArgv: ['--import', 'tsx'],
    })
    started.on('message', hear)
    started.on('error', (error) => {
      failAll(toError(error))
    })
    started.on('exit', () => {
      if (worker === started) {
        failAll(new Error('the thread of the pages ended'))
      }
    })
    started.unref()
    return started
  }
  worker = start()
  return {
    ask: (path, query) => {
      worker ??= start()
      const id = ++asked
      const answer = new Promise<ApiAnswer>((resolve, reject) => {
        waiting.set(id, { resolve, reject })
      })
      const message: PageAsk = { id, path, query: [...query], pullRequests: pullRequests.known() }
      worker.postMessage(message)
      return answer
    },
    mark: () => {
      return String(changes)
    },
    close: async () => {
      const ending = worker
      worker = undefined
      await ending?.terminate()
    },
  }
}
