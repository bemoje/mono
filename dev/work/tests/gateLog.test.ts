import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { gateLogAfter } from '../src/server/gateLogReading'
import { it } from 'vitest'
import path from 'node:path'
import type { SiteGateLog } from '../src/server/siteFacts'
import { saveGateStartAndPrune } from '../src/database/gateRunsTable'
import { useTempRepo } from './helpers/tempRepo'
import { writeFileIn } from './helpers/tempRepo'

const repo = useTempRepo()
const NOW = Date.parse('2026-12-20T12:00:00Z')

const AT = {
  now: NOW,
  isAlive: () => {
    return true
  },
}

/** Records a run started `secondsAgo` as going on, and gives where its log is, from the main checkout. */
function startRun(secondsAgo: number): string {
  const startedMs = NOW - secondsAgo * 1000
  const start = { gate: 'precommit', checkout: repo.path, pid: secondsAgo } as const
  saveGateStartAndPrune(repo.path, { ...start, startedAt: new Date(startedMs).toISOString() }, AT.isAlive)
  return `.work/gates/${startedMs}-precommit.log`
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
    writeFileIn(repo.path, startRun(20), 'older\n')
    const first = foundAfter()
    const later = startRun(10)
    writeFileIn(repo.path, later, 'later\n')
    expect(foundAfter(first.point)).toMatchObject({ path: later, text: 'later\n', isAnew: true })
  })

  it('should wait for the rest of a character cut by a read', () => {
    const log = startRun(10)
    const file = path.join(repo.path, log)
    writeFileIn(repo.path, log, 'a')
    fs.appendFileSync(file, Buffer.from('é').subarray(0, 1))
    const cut = foundAfter()
    expect(cut.text).toBe('a')
    fs.appendFileSync(file, Buffer.from('é').subarray(1))
    expect(foundAfter(cut.point)).toMatchObject({ text: 'é', isAnew: false })
  })

  it.todo('should give the kept log of the newest failed run when none runs')
  it.todo('should give the handle of the open work whose branch the run is on')
})

describe('followRunningGate', () => {
  it.todo('should follow the newest gate that runs, to its end, also when a run that passed deletes its log')
  it.todo('should follow the gate that runs on the branch of the work named')
  it.todo('should say that none runs, and name the kept log of the last failed run of the worktree of the work')
  it.todo('should say that none runs, and name the kept log of the last failed run of any checkout')
})
