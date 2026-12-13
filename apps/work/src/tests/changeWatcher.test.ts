import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { changeListenerOf } from '../server/changeWatcher'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { newEvent } from './helpers/fixtures'
import path from 'node:path'
import { useTempRepo } from './helpers/tempRepo'
import { vi } from 'vitest'
import { writeEvents } from './helpers/tempRepo'
import { writeFileIn } from './helpers/tempRepo'

const repo = useTempRepo()
const PIECE_FOLDER = '.work/2026-12-13-w-1-site'
const PLAN = `${PIECE_FOLDER}/1-plan.md`
/** When the piece was opened: on the day its folder is named by, from UTC-10 to UTC+13. */
const OPENED_AT = '2026-12-13T10:00:00Z'

describe(changeListenerOf.name, () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('tells when a watched file is written, and stops when told', () => {
    const changed = vi.fn()
    const stop = changeListenerOf(repo.path)(changed)
    vi.advanceTimersByTime(1000)
    writeFileIn(repo.path, '.claude/laws.json', '{}')
    vi.advanceTimersByTime(500)
    stop()
    writeFileIn(repo.path, '.claude/laws.json', '{"a":1}')
    vi.advanceTimersByTime(1000)
    expect(changed).toHaveBeenCalledTimes(1)
  })

  it('looks once a tick for all its listeners, tells each of them, and stops looking after the last stops', () => {
    const stats = vi.spyOn(fs, 'statSync')
    try {
      const listen = changeListenerOf(repo.path)
      const statsOfTick = (): number => {
        stats.mockClear()
        vi.advanceTimersByTime(500)
        return stats.mock.calls.length
      }
      const [one, two] = [vi.fn(), vi.fn()]
      const stopOne = listen(one)
      const alone = statsOfTick()
      const stopTwo = listen(two)
      const together = statsOfTick()
      writeFileIn(repo.path, '.claude/laws.json', '{}')
      vi.advanceTimersByTime(500)
      stopOne()
      stopTwo()
      expect([together, one.mock.calls.length, two.mock.calls.length, vi.getTimerCount()]).toEqual([
        alone,
        1,
        1,
        0,
      ])
    } finally {
      stats.mockRestore()
    }
  })

  it('tells once when a gate log appears, and not while it grows', () => {
    writeEvents(repo.path, OPENED_AT, newEvent('work-opened', { work: 'w-1-site', title: 'site' }))
    const changed = vi.fn()
    const stop = changeListenerOf(repo.path)(changed)
    const log = `${PIECE_FOLDER}/gate-small-fixes.log`
    const counts = ['started', 'started\npassed (1)'].map((text) => {
      writeFileIn(repo.path, log, text)
      vi.advanceTimersByTime(500)
      return changed.mock.calls.length
    })
    stop()
    expect(counts).toEqual([1, 1])
  })

  it('tells when a paper of a piece the site shows is added, changed or removed, not one of a folder of no piece', () => {
    writeEvents(repo.path, OPENED_AT, newEvent('work-opened', { work: 'w-1-site', title: 'site' }))
    const changed = vi.fn()
    const stop = changeListenerOf(repo.path)(changed)
    const looks = [
      () => {
        writeFileIn(repo.path, PLAN, '### Task 1: A')
      },
      () => {
        writeFileIn(repo.path, PLAN, '### Task 1: A, longer')
      },
      () => {
        fs.rmSync(path.join(repo.path, PLAN))
      },
      () => {
        writeFileIn(repo.path, '.work/2026-12-13-w-9-none/a.md', 'a')
      },
    ]
    const counts = looks.map((look) => {
      look()
      vi.advanceTimersByTime(500)
      return changed.mock.calls.length
    })
    stop()
    expect(counts).toEqual([1, 2, 3, 3])
  })
})
