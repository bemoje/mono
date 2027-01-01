import type { PageAsk } from './pageDesk'
import type { PageSaid } from './pageDesk'
import { answerApiRequest } from './apiRoutes'
import { pageMemory } from './pageMemory'
import { readGit } from '../git/readGit'
import { runGit } from '../git/runGit'

// The process of the pages: it answers as the server does, with a memory that
// lasts as long as it does

// Only the start of the process of the pages runs this, with the main checkout
const [mainCheckout = ''] = process.argv.slice(2)
const say = (said: PageSaid) => {
  // Once the server is gone, nobody waits for it
  process.send?.(said, undefined, undefined, () => {})
}
const memory = pageMemory(() => {
  say({ kind: 'changed' })
})

process.once('disconnect', () => {
  process.exit()
})
process.on('message', async (asked) => {
  // The cast holds because only the desk of the pages asks
  const { id, path, query, pullRequests } = asked as PageAsk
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
