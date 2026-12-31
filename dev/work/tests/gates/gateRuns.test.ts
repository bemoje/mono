import { DATABASE_FILE } from '../../src/database/database'
import { DatabaseSync } from 'node:sqlite'
import type { GateRun } from '../../src/gates/gateRuns'
import { GATE_RUN_MAX_MS } from '../../src/gates/gateRuns'
import type { GateStart } from '../../src/database/gateRunsTable'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { isGateRunning } from '../../src/gates/gateRuns'
import { isProcessAlive } from '../../src/gates/processAlive'
import { it } from 'vitest'
import path from 'node:path'
import { readGateRuns } from '../../src/database/gateRunsTable'
import { saveGateEnd } from '../../src/database/gateRunsTable'
import { saveGateStartAndPrune } from '../../src/database/gateRunsTable'
import { siteGatesOf } from '../../src/gates/gateRuns'
import { useTempRepo } from '../helpers/tempRepo'
import { vi } from 'vitest'
import { valuesOf } from '../helpers/assertions'
import fs from 'node:fs'

const NOW = Date.parse('2026-12-20T12:00:00Z')
const MAIN = path.resolve('/repo')
const everyProcessAlive = () => {
  return true
}
const noProcessAlive = () => {
  return false
}

const isoAt = (ms: number) => {
  return new Date(ms).toISOString()
}

const runOf = (fields: Partial<GateRun> = {}): GateRun => {
  return { seq: 1, gate: 'precommit', checkout: MAIN, pid: 100, startedAt: isoAt(NOW - 60_000), ...fields }
}

const startOf = (fields: Partial<GateStart> = {}): GateStart => {
  return { gate: 'precommit', checkout: MAIN, pid: 100, startedAt: isoAt(NOW), ...fields }
}

describe(isGateRunning.name, () => {
  it('should be running while not ended, its process alive and started less than GATE_RUN_MAX_MS ago', () => {
    const justUnderTheBound = runOf({ startedAt: isoAt(NOW - GATE_RUN_MAX_MS + 1) })
    expect(isGateRunning(runOf(), NOW, everyProcessAlive)).toBe(true)
    expect(isGateRunning(justUnderTheBound, NOW, everyProcessAlive)).toBe(true)
  })

  it('should not be running once ended, whatever its process', () => {
    const ended = runOf({ endedAt: isoAt(NOW - 1000), exitCode: 0 })
    expect(isGateRunning(ended, NOW, everyProcessAlive)).toBe(false)
    expect(isGateRunning(ended, NOW, noProcessAlive)).toBe(false)
  })

  it('should not be running when its process is gone before it ended', () => {
    expect(isGateRunning(runOf(), NOW, noProcessAlive)).toBe(false)
  })

  it('should not be running at GATE_RUN_MAX_MS after its start, its process alive or not', () => {
    const atTheBound = runOf({ startedAt: isoAt(NOW - GATE_RUN_MAX_MS) })
    expect(isGateRunning(atTheBound, NOW, everyProcessAlive)).toBe(false)
    expect(isGateRunning(atTheBound, NOW, noProcessAlive)).toBe(false)
  })
})

describe(siteGatesOf.name, () => {
  const siteGatesAt = (runs: readonly GateRun[], isAlive = everyProcessAlive) => {
    return siteGatesOf(runs, MAIN, { now: NOW, isAlive })
  }
  const worktree = path.join(MAIN, '.claude', 'worktrees', 'w-1')

  it('should list the runs running, oldest first, with their checkout from the main checkout and . for it', () => {
    const newer = runOf({ seq: 1, checkout: worktree, startedAt: isoAt(NOW - 1000) })
    const older = runOf({ seq: 2, checkout: MAIN, startedAt: isoAt(NOW - 5000) })
    const { running } = siteGatesAt([newer, older])
    expect(
      running.map((run) => {
        return `${run.checkout}:${run.outcome}`
      })
    ).toEqual(['.:running', '.claude/worktrees/w-1:running'])
  })

  it('should give a checkout outside the main checkout by its directory name, never an absolute path', () => {
    const outside = path.resolve('/elsewhere/other-checkout')
    const { running } = siteGatesAt([runOf({ checkout: outside })])
    expect(valuesOf(running, 'checkout')).toEqual(['other-checkout'])
  })

  it('should give the run that ended last as ended, passed by exit code 0 and failed by any other', () => {
    const first = runOf({ seq: 1, endedAt: isoAt(NOW - 3000), exitCode: 1 })
    const last = runOf({ seq: 2, endedAt: isoAt(NOW - 1000), exitCode: 0 })
    expect(siteGatesAt([first, last]).ended).toMatchObject({ outcome: 'passed', exitCode: 0 })
    expect(siteGatesAt([first]).ended).toMatchObject({ outcome: 'failed', exitCode: 1 })
  })

  it('should give a run ended with no exit code, or not ended with its process gone, as stopped', () => {
    const killedBySignal = runOf({ endedAt: isoAt(NOW - 1000) })
    expect(siteGatesAt([killedBySignal]).ended).toMatchObject({ outcome: 'stopped' })
    const processGone = siteGatesAt([runOf()], noProcessAlive)
    expect(processGone.running).toEqual([])
    expect(processGone.ended).toBeUndefined()
  })

  it('should give no ended run when a run started after it ended', () => {
    const ended = runOf({ seq: 1, endedAt: isoAt(NOW - 3000), exitCode: 0 })
    const startedAfter = runOf({ seq: 2, startedAt: isoAt(NOW - 2000) })
    const startedBefore = runOf({ seq: 3, startedAt: isoAt(NOW - 4000) })
    expect(siteGatesAt([ended, startedAfter]).ended).toBeUndefined()
    expect(siteGatesAt([ended, startedBefore]).ended).toMatchObject({ outcome: 'passed' })
  })

  it('should leave out the branch on a detached HEAD', () => {
    const { running } = siteGatesAt([runOf({ seq: 1, branch: 'dev' }), runOf({ seq: 2 })])
    expect(running[0]).toHaveProperty('branch', 'dev')
    expect(running[1]).not.toHaveProperty('branch')
  })

  it('should give nothing running and no ended run of no runs', () => {
    expect(siteGatesAt([])).toEqual({ running: [] })
  })
})

describe('the gate_runs table', () => {
  const repo = useTempRepo()
  const pidsOfRuns = () => {
    return valuesOf(readGateRuns(repo.path), 'pid')
  }

  describe(saveGateStartAndPrune.name, () => {
    it('should insert the start of a run and give its seq', () => {
      const first = saveGateStartAndPrune(repo.path, startOf({ branch: 'dev' }), everyProcessAlive)
      const second = saveGateStartAndPrune(repo.path, startOf({ gate: 'prepush' }), everyProcessAlive)
      expect([first, second]).toEqual([1, 2])
      expect(readGateRuns(repo.path)[0]).toEqual({ seq: 1, ...startOf({ branch: 'dev' }) })
    })

    it('should delete every ended run, every run whose process is gone and every run past the bound', () => {
      const oldStart = NOW - GATE_RUN_MAX_MS - 1000
      const youngStart = isoAt(NOW - GATE_RUN_MAX_MS + 1000)
      const save = (pid: number, startedAt: string) => {
        return saveGateStartAndPrune(repo.path, startOf({ pid, startedAt }), everyProcessAlive)
      }
      save(1, isoAt(oldStart))
      const ended = save(2, youngStart)
      save(3, youngStart)
      save(4, youngStart)
      saveGateEnd(repo.path, ended, { endedAt: isoAt(NOW - 3000), exitCode: 0 })
      const isGone = (pid: number) => {
        return pid !== 3
      }
      saveGateStartAndPrune(repo.path, startOf({ pid: 5, startedAt: isoAt(NOW) }), isGone)
      expect(pidsOfRuns()).toEqual([4, 5])
    })

    it('should keep the newest run that is over of each other checkout that is there', () => {
      const checkout = (name: string) => {
        fs.mkdirSync(path.join(repo.path, name), { recursive: true })
        return path.join(repo.path, name)
      }
      const [a, b, c] = [checkout('a'), checkout('b'), checkout('c')]
      const gone = path.join(repo.path, 'gone')
      const save = (pid: number, at: string) => {
        return saveGateStartAndPrune(repo.path, startOf({ pid, checkout: at }), everyProcessAlive)
      }
      const runs = [a, a, b, b, c, gone, repo.path, a].map((at, i) => {
        return save(i + 1, at)
      })
      // By the run's pid: how long after its start it ended, and its exit code. The last one goes on
      const ends = [
        [3000, 0],
        [1000, 0],
        [1000, 1],
        [2000, 0],
        [2000, undefined],
        [2000, 0],
        [2000, 0],
      ] as const
      ends.forEach(([after, exitCode], i) => {
        const end = { endedAt: isoAt(NOW + after), ...(exitCode === undefined ? {} : { exitCode }) }
        // there is one: a run was saved for each
        saveGateEnd(repo.path, runs[i]!, end)
      })
      save(9, repo.path)
      expect(pidsOfRuns()).toEqual([1, 3, 4, 5, 8, 9])
    })

    it('should add the tree column to a gate_runs table made without it', () => {
      fs.mkdirSync(path.join(repo.path, '.work'))
      const db = new DatabaseSync(path.join(repo.path, DATABASE_FILE))
      db.exec(`
        CREATE TABLE gate_runs (
          seq INTEGER PRIMARY KEY AUTOINCREMENT, gate TEXT NOT NULL, branch TEXT, checkout TEXT NOT NULL,
          pid INTEGER NOT NULL, started_at TEXT NOT NULL, ended_at TEXT, exit_code INTEGER
        );
        INSERT INTO gate_runs (gate, checkout, pid, started_at) VALUES ('precommit', 'x', 100, '${isoAt(NOW)}');
      `)
      db.close()
      expect(readGateRuns(repo.path)).toEqual([{ seq: 1, ...startOf({ checkout: 'x' }) }])
      saveGateEnd(repo.path, 1, { endedAt: isoAt(NOW + 1000), exitCode: 0, tree: 'abc123' })
      expect(readGateRuns(repo.path)).toMatchObject([{ exitCode: 0, tree: 'abc123' }])
    })

    it('should keep each run running, of the same checkout as of another', () => {
      saveGateStartAndPrune(repo.path, startOf({ pid: 1, checkout: MAIN }), everyProcessAlive)
      saveGateStartAndPrune(repo.path, startOf({ pid: 2, checkout: MAIN }), everyProcessAlive)
      saveGateStartAndPrune(repo.path, startOf({ pid: 3, checkout: path.join(MAIN, 'other') }), everyProcessAlive)
      saveGateStartAndPrune(repo.path, startOf({ pid: 4, checkout: MAIN }), everyProcessAlive)
      expect(pidsOfRuns()).toEqual([1, 2, 3, 4])
    })
  })

  describe(saveGateEnd.name, () => {
    it('should save the end of a run with its exit code, and with none when a signal ended it', () => {
      const withCode = saveGateStartAndPrune(repo.path, startOf({ pid: 1 }), everyProcessAlive)
      const bySignal = saveGateStartAndPrune(repo.path, startOf({ pid: 2 }), everyProcessAlive)
      saveGateEnd(repo.path, withCode, { endedAt: isoAt(NOW + 1000), exitCode: 7 })
      saveGateEnd(repo.path, bySignal, { endedAt: isoAt(NOW + 2000) })
      const [codeRun, signalRun] = readGateRuns(repo.path)
      expect(codeRun).toMatchObject({ endedAt: isoAt(NOW + 1000), exitCode: 7 })
      expect(signalRun).toMatchObject({ endedAt: isoAt(NOW + 2000) })
      expect(signalRun).not.toHaveProperty('exitCode')
    })

    it('should leave the runs as they are when the run was deleted since', () => {
      saveGateStartAndPrune(repo.path, startOf(), everyProcessAlive)
      const before = readGateRuns(repo.path)
      saveGateEnd(repo.path, 99, { endedAt: isoAt(NOW + 1000), exitCode: 0 })
      expect(readGateRuns(repo.path)).toEqual(before)
    })
  })

  describe(readGateRuns.name, () => {
    it('should give no runs and make no database when there is none', () => {
      expect(readGateRuns(repo.path)).toEqual([])
      expect(fs.readdirSync(repo.path)).toEqual([])
    })
  })
})

describe(isProcessAlive.name, () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  const killFailingWith = (code: string) => {
    vi.spyOn(process, 'kill').mockImplementation(() => {
      throw Object.assign(new Error(code), { code })
    })
  }

  it('should be alive when signal 0 reaches the process, and when it is refused with EPERM', () => {
    const kill = vi.spyOn(process, 'kill').mockImplementation(() => {
      return true
    })
    expect(isProcessAlive(4242)).toBe(true)
    expect(kill).toHaveBeenCalledWith(4242, 0)
    killFailingWith('EPERM')
    expect(isProcessAlive(4242)).toBe(true)
  })

  it('should not be alive for ESRCH, and throw for any other error', () => {
    killFailingWith('ESRCH')
    expect(isProcessAlive(4242)).toBe(false)
    killFailingWith('EINVAL')
    expect(() => {
      return isProcessAlive(4242)
    }).toThrow('EINVAL')
  })
})
