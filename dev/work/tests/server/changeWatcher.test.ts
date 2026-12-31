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
import { onTestFinished } from 'vitest'
import path from 'node:path'
import { saveGateEnd } from '../../src/database/gateRunsTable'
import { saveGateStartAndPrune } from '../../src/database/gateRunsTable'
import { useTempRepo } from '../helpers/tempRepo'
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
  it.todo('should tell of a change when a dot turns, when an agent falls silent and when the day turns')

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
