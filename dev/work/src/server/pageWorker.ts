import type { PageAsk } from './pageDesk'
import type { PageSaid } from './pageDesk'
import { answerApiRequest } from './apiRoutes'
import { pageMemory } from './pageMemory'
import { parentPort } from 'node:worker_threads'
import { readGit } from '../git/readGit'
import { runGit } from '../git/runGit'
import { workerData } from 'node:worker_threads'

// The thread of the pages: it answers as the server does, with a memory that
// lasts as long as it does

// The cast holds because only the desk of the pages starts this, with this
const { mainCheckout } = workerData as { readonly mainCheckout: string }
const say = (said: PageSaid) => {
  parentPort?.postMessage(said)
}
const memory = pageMemory(() => {
  say({ kind: 'changed' })
})

parentPort?.on('message', async ({ id, path, query, pullRequests }: PageAsk) => {
  const wanted = new Set<string>()
  const request = {
    method: 'GET',
    path,
    query: new URLSearchParams(
      query.map(([name, value]) => {
        return [name, value]
      })
    ),
    body: undefined,
  }
  const answer = await answerApiRequest(request, mainCheckout, {
    run: runGit,
    readGit,
    memory,
    pullRequests: {
      of: (handle) => {
        wanted.add(handle)
        return pullRequests[handle]
      },
    },
  })
  say({ kind: 'answer', id, answer, wanted: [...wanted] })
})
