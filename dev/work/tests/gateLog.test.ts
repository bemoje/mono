import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { followRunningGate } from '../src/commands/gateLog'
import fs from 'node:fs'
import { gateLogAfter } from '../src/server/gateLogReading'
import { it } from 'vitest'
import { newEvent } from './helpers/fixtures'
import path from 'node:path'
import type { SiteGateLog } from '../src/server/siteFacts'
import { saveGateEnd } from '../src/database/gateRunsTable'
import { saveGateStartAndPrune } from '../src/database/gateRunsTable'
import { useTempRepo } from './helpers/tempRepo'
import { vi } from 'vitest'
import { writeEvents } from './helpers/tempRepo'
import { writeFileIn } from './helpers/tempRepo'

const repo = useTempRepo()
const NOW = Date.parse('2026-12-20T12:00:00Z')

const AT = {
  now: NOW,
  isAlive: () => {
    return true
  },
}

/** Records a run started `secondsAgo` as going on, and gives its number and where its log is, from the main checkout. */
function recordRun(secondsAgo: number, on: { checkout?: string; branch?: string } = {}) {
  const startedMs = NOW - secondsAgo * 1000
  const { checkout = repo.path, branch } = on
  fs.mkdirSync(checkout, { recursive: true })
  const start = { gate: 'precommit', checkout, pid: secondsAgo, ...(branch ? { branch } : {}) } as const
  const startedAt = new Date(startedMs).toISOString()
  const seq = saveGateStartAndPrune(repo.path, { ...start, startedAt }, AT.isAlive)
  return { seq, log: `.work/gates/${startedMs}-precommit.log` }
}

/** The same, with its log written; gives where that is. */
function startRun(secondsAgo: number, on: { checkout?: string; branch?: string } = {}): string {
  const { log } = recordRun(secondsAgo, on)
  writeFileIn(repo.path, log, `of the run ${secondsAgo} seconds ago\n`)
  return log
}

function end(seq: number, secondsAgo: number, exitCode: number): void {
  saveGateEnd(repo.path, seq, { endedAt: new Date(NOW - secondsAgo * 1000).toISOString(), exitCode })
}

/** A run that failed `endedAgo` seconds ago, its log kept; gives where that is. */
function failedRun(endedAgo: number, checkout = repo.path): string {
  const { seq, log } = recordRun(endedAgo + 100, { checkout })
  writeFileIn(repo.path, log, `failed ${endedAgo} seconds ago\n`)
  end(seq, endedAgo, 1)
  return log
}

const worktreeOf = (handle: string) => {
  return path.join(repo.path, '.claude', 'worktrees', handle)
}

function openWork(work: string): void {
  writeEvents(repo.path, '2026-12-20T10:00:00Z', newEvent('work-opened', { work, title: 'site' }))
}

function foundAfter(point?: string): Extract<SiteGateLog, { isFound: true }> {
  const found = gateLogAfter(repo.path, point, AT)
  if (!found.isFound) {
    throw new Error('no gate log found')
  }
  return found
}

describe(gateLogAfter.name, () => {
  it('should say there is no log, then start over at the log of a run started later', () => {
    expect(gateLogAfter(repo.path, undefined, AT)).toEqual({ isFound: false })
    writeFileIn(repo.path, recordRun(20).log, 'older\n')
    const first = foundAfter()
    const later = recordRun(10).log
    writeFileIn(repo.path, later, 'later\n')
    expect(foundAfter(first.point)).toMatchObject({ path: later, text: 'later\n', isAnew: true })
  })

  it('should wait for the rest of a character cut by a read', () => {
    const log = recordRun(10).log
    const file = path.join(repo.path, log)
    writeFileIn(repo.path, log, 'a')
    fs.appendFileSync(file, Buffer.from('é').subarray(0, 1))
    const cut = foundAfter()
    expect(cut.text).toBe('a')
    fs.appendFileSync(file, Buffer.from('é').subarray(1))
    expect(foundAfter(cut.point)).toMatchObject({ text: 'é', isAnew: false })
  })

  it('should give the kept log of the newest failed run when none runs', () => {
    const newest = failedRun(10, worktreeOf('w-1-site'))
    failedRun(20)
    expect(foundAfter()).toMatchObject({ path: newest, isRunning: false, text: 'failed 10 seconds ago\n' })
  })

  it('should give the handle of the open work whose branch the run is on', () => {
    openWork('w-1-site')
    startRun(20, { branch: 'w-1-site' })
    expect(foundAfter().handle).toBe('w-1-site')
    startRun(10, { branch: 'dev' })
    expect(foundAfter()).not.toHaveProperty('handle')
  })
})

describe(followRunningGate.name, () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  /** Follows with the clock of the test, and gives what was written so far. */
  const follow = (name?: string) => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    const written: string[] = []
    const write = (text: string) => {
      written.push(text)
    }
    const how = {
      write,
      isAlive: AT.isAlive,
      now: () => {
        return NOW
      },
    }
    const done = followRunningGate(repo.path, name, how)
    return {
      done,
      text: () => {
        return written.join('')
      },
    }
  }

  it('should follow the newest gate that runs, to its end, also when a run that passed deletes its log', async () => {
    startRun(20, { checkout: worktreeOf('w-1-site') })
    const { seq, log } = recordRun(10)
    const file = path.join(repo.path, log)
    writeFileIn(repo.path, log, 'first\n')
    const { done, text } = follow()
    expect(text()).toContain('first\n')
    fs.appendFileSync(file, 'last\n')
    end(seq, 0, 0)
    fs.rmSync(file)
    await vi.advanceTimersToNextTimerAsync()
    await done
    expect(text()).toContain('first\nlast\n')
    expect(text()).not.toContain('20 seconds ago')
  })

  it('should follow the gate that runs on the branch of the work named', async () => {
    openWork('w-1-site')
    const { seq, log } = recordRun(20, { checkout: worktreeOf('w-1-site'), branch: 'w-1-site' })
    writeFileIn(repo.path, log, 'of the work\n')
    startRun(10, { branch: 'dev' })
    const { done, text } = follow('w-1')
    end(seq, 0, 1)
    await vi.advanceTimersToNextTimerAsync()
    await done
    expect(text()).toContain('of the work\n')
    expect(text()).not.toContain('10 seconds ago')
  })

  it('should say that none runs, and name the kept log of the last failed run of the worktree of the work', async () => {
    openWork('w-1-site')
    const ofWork = failedRun(20, worktreeOf('w-1-site'))
    const newer = failedRun(10)
    const { done, text } = follow('w-1')
    await done
    expect(text()).toContain(ofWork)
    expect(text()).not.toContain(newer)
  })

  it('should say that none runs, and name the kept log of the last failed run of any checkout', async () => {
    const older = failedRun(20)
    const newest = failedRun(10, worktreeOf('w-1-site'))
    const { done, text } = follow()
    await done
    expect(text()).toContain(newest)
    expect(text()).not.toContain(older)
  })
})
