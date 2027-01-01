import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { onTestFinished } from 'vitest'
import { pageDeskOf } from '../../src/server/pageDesk'
import path from 'node:path'
import { PROCESS_TEST_MS } from '../helpers/limits'
import { pathToFileURL } from 'node:url'
import { useTempRepo } from '../helpers/tempRepo'
import { vi } from 'vitest'
import { writeFileIn } from '../helpers/tempRepo'

// A thread that does as the path asked says: answers, stays silent, throws or ends
const THREAD = `
import { parentPort, threadId } from 'node:worker_threads'
parentPort.on('message', ({ id, path }) => {
  if (path === '/answer') {
    const answer = { status: 200, body: { threadId } }
    parentPort.postMessage({ kind: 'answer', id, answer, wanted: [] })
  }
  if (path === '/throw') {
    throw new Error('the thread broke')
  }
  if (path === '/end') {
    process.exit()
  }
})
`
// The limit of a test's own clock, which no thread is raced against
const LIMIT_MS = 1000

const repo = useTempRepo()

/** A desk whose thread is the one above, closed with the test; its limit passes only when the test says so. */
function deskOfTestThread() {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  writeFileIn(repo.path, 'thread.mjs', THREAD)
  const pullRequests = {
    of: () => {
      return undefined
    },
    known: () => {
      return {}
    },
  }
  const threadFile = pathToFileURL(path.join(repo.path, 'thread.mjs'))
  const desk = pageDeskOf(repo.path, pullRequests, { threadFile, answerWithinMs: LIMIT_MS })
  onTestFinished(async () => {
    await desk.close()
    vi.useRealTimers()
  })
  const ask = (asked: string) => {
    return desk.ask(asked, new URLSearchParams())
  }
  // Which thread answers
  const threadOfAnswer = async () => {
    const { body } = await ask('/answer')
    // The cast holds because the thread above answers so
    return (body as { threadId: number }).threadId
  }
  return { desk, ask, threadOfAnswer }
}

// Each thread is TypeScript's loader started anew
describe(pageDeskOf.name, { timeout: PROCESS_TEST_MS }, () => {
  it('should reject what waits when the thread throws, ends or takes too long, and answer the next by a new one', async () => {
    const { ask, threadOfAnswer } = deskOfTestThread()
    const first = await threadOfAnswer()

    await expect(ask('/throw')).rejects.toThrow('the thread broke')
    const second = await threadOfAnswer()

    await expect(ask('/end')).rejects.toThrow('the thread of the pages ended')
    const third = await threadOfAnswer()

    const tooLong = expect(ask('/silent')).rejects.toThrow('the page was not made in 1 s')
    await vi.advanceTimersByTimeAsync(LIMIT_MS)
    await tooLong
    const fourth = await threadOfAnswer()

    expect(new Set([first, second, third, fourth]).size).toBe(4)
  })

  it('should reject what waits and what is asked later once it is closed', async () => {
    const { desk, ask } = deskOfTestThread()
    const waiting = expect(ask('/silent')).rejects.toThrow('the server is stopping')

    await desk.close()

    await waiting
    await expect(ask('/answer')).rejects.toThrow('the server is stopping')
  })
})
