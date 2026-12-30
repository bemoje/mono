import { attentionOf } from '../../src/status/attention'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { gatherStatus } from '../../src/status/gatherStatus'
import { gitSaying } from '../helpers/fixtures'
import { it } from 'vitest'
import { newEvent } from '../helpers/fixtures'
import { useTempRepo } from '../helpers/tempRepo'
import { writeEvents } from '../helpers/tempRepo'

const repo = useTempRepo()
const TASK = 't-1-fix'
// Local times: a hold comes due by the local date
const DAY_BEFORE = new Date(2026, 11, 18, 23, 59).getTime()
const DUE_DAY = new Date(2026, 11, 19, 0, 1).getTime()

/** What the lead is told at `now` of a task held so, whose agent reported before. */
function toldAt(now: number, hold: { until: string; starts: string }): string[] {
  writeEvents(
    repo.path,
    '2026-12-12T10:00:00Z',
    newEvent('task-opened', { task: TASK, title: 'fix' }),
    newEvent('agent-joined', { task: TASK, agent: 'a1', role: 'agent' }),
    newEvent('agent-reported', { task: TASK, agent: 'a1', did: 'done' }),
    newEvent('held', { task: TASK, ...hold })
  )
  return tellAt(now)
}

function tellAt(now: number): string[] {
  const facts = gatherStatus(repo.path, { run: gitSaying(), laws: [], now })
  return attentionOf(facts, now).map(({ say }) => {
    return say
  })
}

describe(attentionOf.name, () => {
  it('should say nothing of a held task before its day, and of one that waits on words ever', () => {
    expect(toldAt(DAY_BEFORE, { until: '2026-12-19, after the release', starts: 'itself' })).toEqual([])
    expect(toldAt(DUE_DAY, { until: 'the release is out', starts: 'on-word' })).toEqual([])
  })

  it("should have the lead start a due hold on the owner's word only", () => {
    const [say, ...more] = toldAt(DUE_DAY, { until: '2026-12-19', starts: 'on-word' })
    expect(say).toContain(`start it (yarn work start ${TASK}) only on their word`)
    expect(more).toEqual([])
  })

  it('should have the lead start a due hold that starts itself now', () => {
    expect(toldAt(DUE_DAY, { until: '2026-12-19', starts: 'itself' })).toEqual([
      expect.stringContaining(`start it now, with yarn work start ${TASK}`),
    ])
  })

  it('should tell of the report again once the hold is over', () => {
    toldAt(DAY_BEFORE, { until: '2026-12-19', starts: 'on-word' })
    writeEvents(repo.path, '2026-12-13T10:00:00Z', newEvent('started', { task: TASK }))
    expect(tellAt(DAY_BEFORE)).toEqual([expect.stringContaining('has reported: read its report')])
  })

  it('should keep telling what the owner asked on the site to start, until it is started', () => {
    toldAt(DAY_BEFORE, { until: 'the release is out', starts: 'on-word' })
    writeEvents(repo.path, '2026-12-13T10:00:00Z', newEvent('start-asked', { by: 'owner', task: TASK }))
    expect(tellAt(DAY_BEFORE)).toEqual([
      `the owner asked on the site to start ${TASK}: run yarn work start ${TASK}, and begin it`,
    ])
  })
})
