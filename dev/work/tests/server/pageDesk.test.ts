import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { onTestFinished } from 'vitest'
import { pageDeskOf } from '../../src/server/pageDesk'
import type { StartPageProcess } from '../../src/server/startPageProcess'
import { vi } from 'vitest'

// The limit of a test's own clock
const LIMIT_MS = 1000

/** A desk whose processes do as the path asked says: answer, end or stay silent. Its limit passes when the test says so. */
function deskOfTestProcesses() {
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  // The processes that were ended, by their number
  const endedByDesk: number[] = []
  let started = 0
  const startProcess: StartPageProcess = (_mainCheckout, { said, ended }) => {
    const number = ++started
    return {
      ask: ({ id, path }) => {
        if (path === '/answer') {
          said({ kind: 'answer', id, answer: { status: 200, body: number }, wanted: [] })
        }
        if (path === '/end') {
          ended()
        }
      },
      end: async () => {
        endedByDesk.push(number)
        ended()
      },
    }
  }
  const pullRequests = {
    of: () => {
      return undefined
    },
    known: () => {
      return {}
    },
  }
  const desk = pageDeskOf('main', pullRequests, { startProcess, answerWithinMs: LIMIT_MS })
  const ask = (asked: string) => {
    return desk.ask(asked, new URLSearchParams())
  }
  // Which process answers
  const processOfAnswer = async () => {
    return (await ask('/answer')).body
  }
  return { desk, ask, processOfAnswer, endedByDesk }
}

describe(pageDeskOf.name, () => {
  it('should reject what waits when the process ends or takes too long, and answer the next by a new one', async () => {
    const { ask, processOfAnswer, endedByDesk } = deskOfTestProcesses()
    await expect(processOfAnswer()).resolves.toBe(1)

    await expect(ask('/end')).rejects.toThrow('the process of the pages ended')
    await expect(processOfAnswer()).resolves.toBe(2)

    const tooLong = expect(ask('/silent')).rejects.toThrow('the page was not made in 1 s')
    await vi.advanceTimersByTimeAsync(LIMIT_MS)
    await tooLong
    expect(endedByDesk).toEqual([2])
    await expect(processOfAnswer()).resolves.toBe(3)
  })

  it('should reject what waits and what is asked later once it is closed', async () => {
    const { desk, ask, endedByDesk } = deskOfTestProcesses()
    const waiting = expect(ask('/silent')).rejects.toThrow('the server is stopping')

    await desk.close()

    await waiting
    expect(endedByDesk).toEqual([1])
    await expect(ask('/answer')).rejects.toThrow('the server is stopping')
  })
})
