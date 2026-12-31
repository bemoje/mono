import { DATABASE_FILE } from '../../src/database/database'
import { GATE_RUN_MAX_MS } from '../../src/gates/gateRuns'
import type { GateStart } from '../../src/database/gateRunsTable'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { changeListenerOf } from '../../src/server/changeWatcher'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { daysToMs } from '@bemoje/date/daysToMs'
import { minutesToMs } from '@bemoje/date/minutesToMs'
import { newEvent } from '../helpers/fixtures'
import { onTestFinished } from 'vitest'
import path from 'node:path'
import { saveGateEnd } from '../../src/database/gateRunsTable'
import { saveGateStartAndPrune } from '../../src/database/gateRunsTable'
import { saveAgentStep } from '../../src/database/liveTable'
import { SILENT_END_MS } from '../../src/agents/agentStatus'
import { useTempRepo } from '../helpers/tempRepo'
import { writeEvents } from '../helpers/tempRepo'
import { WORK_STEP_BOUNDS } from '@bemoje/devkit/src/repo/config/WORK_STEP_BOUNDS'
import { vi } from 'vitest'

const NOW = Date.parse('2026-12-20T12:00:00Z')
const LOOK_EVERY_MS = 500

const repo = useTempRepo()

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})

afterEach(() => {
  vi.useRealTimers()
})

const startOf = (pid: number): GateStart => {
  return { gate: 'precommit', checkout: repo.path, pid, startedAt: new Date(NOW).toISOString() }
}

/** The database as another process wrote it: its file has another time, whatever the clock of the file system. */
function writeDatabaseWith(write: () => void): void {
  write()
  const file = path.join(repo.path, DATABASE_FILE)
  const later = new Date(fs.statSync(file).mtimeMs + 10_000)
  fs.utimesSync(file, later, later)
}

/** Listens as the site server does; `isAlive` says which processes live. The listening ends with the test. */
function listeningWith(isAlive: (pid: number) => boolean) {
  const onChange = vi.fn()
  const stop = changeListenerOf(repo.path, isAlive)(onChange)
  onTestFinished(stop)
  return onChange
}

const lookOnce = () => {
  vi.advanceTimersByTime(LOOK_EVERY_MS)
}

describe(changeListenerOf.name, () => {
  it('should tell of a change when a dot turns, when an agent falls silent and when the day turns', () => {
    const at = new Date(NOW).toISOString()
    writeEvents(repo.path, at, newEvent('agent-joined', { agent: 'a1', role: 'agent' }))
    saveAgentStep(repo.path, 'a1', { isStart: true, call: 'c1', what: 'Bash: Run', at })
    const onChange = listeningWith(() => {
      return true
    })
    // The looks up to a time, and how many changes they told of
    const toldBy = (time: number) => {
      vi.setSystemTime(time - LOOK_EVERY_MS)
      lookOnce()
      return onChange.mock.calls.length
    }

    expect(toldBy(NOW + minutesToMs(WORK_STEP_BOUNDS.yellowAfterMinutes))).toBe(0)
    expect(toldBy(NOW + minutesToMs(WORK_STEP_BOUNDS.yellowAfterMinutes) + 1)).toBe(1)
    expect(toldBy(NOW + minutesToMs(WORK_STEP_BOUNDS.redAfterMinutes) + 1)).toBe(2)
    expect(toldBy(NOW + SILENT_END_MS + 1)).toBe(3)
    expect(toldBy(NOW + SILENT_END_MS + minutesToMs(1))).toBe(3)
    expect(toldBy(NOW + daysToMs(1))).toBe(4)
  })

  describe('the gates', () => {
    it('should tell of a change when a gate starts and when it ends: the database is written', () => {
      const onChange = listeningWith(() => {
        return true
      })
      lookOnce()
      expect(onChange).not.toHaveBeenCalled()
      let seq = 0
      writeDatabaseWith(() => {
        seq = saveGateStartAndPrune(repo.path, startOf(1), () => {
          return true
        })
      })
      lookOnce()
      expect(onChange).toHaveBeenCalledTimes(1)
      writeDatabaseWith(() => {
        saveGateEnd(repo.path, seq, { endedAt: new Date(NOW).toISOString(), exitCode: 0 })
      })
      lookOnce()
      expect(onChange).toHaveBeenCalledTimes(2)
    })

    it('should tell of a change when the process of a run not ended dies, with no write of the database', () => {
      let isAlive = true
      const onChange = listeningWith(() => {
        return isAlive
      })
      writeDatabaseWith(() => {
        saveGateStartAndPrune(repo.path, startOf(1), () => {
          return true
        })
      })
      lookOnce()
      expect(onChange).toHaveBeenCalledTimes(1)
      isAlive = false
      lookOnce()
      expect(onChange).toHaveBeenCalledTimes(2)
    })

    it('should tell of a change when a run not ended passes GATE_RUN_MAX_MS', () => {
      saveGateStartAndPrune(repo.path, startOf(1), () => {
        return true
      })
      const onChange = listeningWith(() => {
        return true
      })
      vi.setSystemTime(NOW + GATE_RUN_MAX_MS - LOOK_EVERY_MS - 1)
      lookOnce()
      expect(onChange).not.toHaveBeenCalled()
      lookOnce()
      expect(onChange).toHaveBeenCalledTimes(1)
    })

    it('should tell of no change while the same gates run', () => {
      saveGateStartAndPrune(repo.path, startOf(1), () => {
        return true
      })
      saveGateStartAndPrune(repo.path, startOf(2), () => {
        return true
      })
      const onChange = listeningWith(() => {
        return true
      })
      for (let look = 0; look < 5; look++) {
        lookOnce()
      }
      expect(onChange).not.toHaveBeenCalled()
    })
  })
})
