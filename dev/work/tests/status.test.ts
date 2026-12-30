import { SILENT_END_MS } from '../src/agents/agentStatus'
import { agentStateAt } from '../src/agents/agentStatus'
import { agentsOf } from '../src/agents/agentStatus'
import { gatherStatus } from '../src/status/gatherStatus'
import { gitSaying } from './helpers/fixtures'
import { newEvent } from './helpers/fixtures'
import { owedNext } from '../src/works/workStage'
import type { RunGit } from '../src/git/runGit'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { storedEvent } from './helpers/fixtures'
import { useTempRepo } from './helpers/tempRepo'
import { writeEvents } from './helpers/tempRepo'
import { writeFileIn } from './helpers/tempRepo'

const joined = storedEvent('1', '2026-12-12T10:00:00Z', {
  type: 'agent-joined',
  work: 'w',
  agent: 'a1',
  role: 'r',
})
const report = { type: 'agent-reported', work: 'w', agent: 'a1', did: 'done' }
const reported = storedEvent('2', '2026-12-12T10:05:00Z', report)

describe(agentStateAt.name, () => {
  it('says an agent reported when a report came, and running again after a sign of life well after it', () => {
    const stateWithSignAt = (lastSignAt: string) => {
      return agentStateAt({ lastSignAt, reportedAt: reported.at }, Date.parse('2026-12-12T10:10:00Z'))
    }
    expect(stateWithSignAt('2026-12-12T10:06:00Z')).toBe('reported')
    expect(stateWithSignAt('2026-12-12T10:09:00Z')).toBe('running')
  })

  it('should keep an agent with no report running for SILENT_END_MS with no sign of life, and end it a millisecond after', () => {
    const agent = { lastSignAt: joined.at }
    const signMs = Date.parse(joined.at)
    expect(
      [signMs, signMs + SILENT_END_MS, signMs + SILENT_END_MS + 1].map((now) => {
        return agentStateAt(agent, now)
      })
    ).toEqual(['running', 'running', 'ended'])
  })

  it('should count the silence from its row of live and not from its join, on both sides of SILENT_END_MS', () => {
    const rowAt = new Date(Date.parse(joined.at) + SILENT_END_MS).toISOString()
    // there is one: the join is of the work
    const agent = agentsOf([joined], 'w', () => {
      return { at: rowAt }
    })[0]!
    const rowMs = Date.parse(rowAt)
    expect(
      [rowMs + SILENT_END_MS, rowMs + SILENT_END_MS + 1].map((now) => {
        return agentStateAt(agent, now)
      })
    ).toEqual(['running', 'ended'])
  })

  it('should make an ended agent running again on a new sign of life', () => {
    const now = Date.parse(joined.at) + SILENT_END_MS + 60_000
    // there is one: the join is of the work
    const silent = agentsOf([joined], 'w')[0]!
    const signOfLife = () => {
      return { at: new Date(now - 1000).toISOString() }
    }
    // there is one: the join is of the work
    const revived = agentsOf([joined], 'w', signOfLife)[0]!
    expect([agentStateAt(silent, now), agentStateAt(revived, now)]).toEqual(['ended', 'running'])
  })

  it('should make an agent sent on after its report, then silent for over SILENT_END_MS, reported again', () => {
    const sentOnAt = new Date(Date.parse(reported.at) + 10 * 60_000).toISOString()
    const agent = { lastSignAt: sentOnAt, reportedAt: reported.at }
    const sentOnMs = Date.parse(sentOnAt)
    expect(
      [sentOnMs, sentOnMs + SILENT_END_MS, sentOnMs + SILENT_END_MS + 1].map((now) => {
        return agentStateAt(agent, now)
      })
    ).toEqual(['running', 'running', 'reported'])
  })

  it('should keep an agent that reported and sent no sign after as reported, however long ago', () => {
    const agent = { lastSignAt: joined.at, reportedAt: reported.at }
    expect(agentStateAt(agent, Date.parse(reported.at) + 10 * SILENT_END_MS)).toBe('reported')
  })
})

describe(gatherStatus.name, () => {
  const repo = useTempRepo()
  const WORK = 'w-1-x'
  const TASK = 't-1-y'
  const [REVIEWED, UNNAMED, TREE] = ['01'.repeat(20), 'ff'.repeat(20), 'aa'.repeat(20)]
  const SPEC = ['build, opus', 'review, opus', 'gate: yarn prepush']
    .map((kind, i) => {
      return `### Subtask ${i + 1}: S (${kind})`
    })
    .join('\n')

  /** The stage of the work, gated on `passed`, when git says the tips `refs` of its branch. */
  const gatheredWith = (refs: string, passed = REVIEWED) => {
    writeEvents(
      repo.path,
      '2026-12-12T09:00:00Z',
      newEvent('work-opened', { work: WORK, title: 'x' }),
      newEvent('task-opened', { task: TASK, title: 'y' })
    )
    writeEvents(repo.path, '2026-12-12T12:00:00Z', newEvent('gate-passed', { gate: 'prepush', head: passed }))
    writeFileIn(repo.path, `.work/2026-12-12-${WORK}/spec.md`, SPEC)
    const logged = gitSaying([
      { subject: 'review', body: `Work: ${WORK}\nSubtask: 2` },
      { subject: 'build', body: `Work: ${WORK}\nSubtask: 1` },
      { subject: 'task', body: `Task: ${TASK}` },
    ])
    const run: RunGit = (args, cwd) => {
      return args[0] === 'for-each-ref' ? refs : logged(args, cwd)
    }
    return gatherStatus(repo.path, { run, laws: [], now: Date.parse('2026-12-12T13:00:00Z') })
  }
  const owedWith = (refs: string, passed?: string) => {
    const [work] = gatheredWith(refs, passed).works
    return owedNext(work!.stage, WORK)
  }

  it('should owe the gate again for a commit on the branch of a work that does not name it', () => {
    const owed = owedWith(`${UNNAMED} ${TREE} refs/heads/${WORK}\n`)
    expect(owed).toContain('subtask 3 (gate)')
    expect(owed).toContain('newest commit fffffff')
  })

  it('should count a pass on the new tip of the branch', () => {
    const [work] = gatheredWith(`${UNNAMED} ${TREE} refs/heads/${WORK}\n`, UNNAMED).works
    expect(work?.stage.kind).toBe('ready-to-close')
    expect(work?.gatePasses).toHaveLength(1)
  })

  it('should go by the commit messages for a work with no branch', () => {
    expect(owedWith('')).toContain('to be closed')
  })

  it('should gate a task by the commits that name it, whatever branches there are', () => {
    const [task] = gatheredWith(`${UNNAMED} ${TREE} refs/heads/${TASK}\n`, '03'.repeat(20)).tasks
    expect(task?.closeRefusal).toBeUndefined()
  })
})
