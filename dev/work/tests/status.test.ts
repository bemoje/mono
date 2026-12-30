import { SILENT_END_MS } from '../src/agents/agentStatus'
import { agentStateAt } from '../src/agents/agentStatus'
import { agentsOf } from '../src/agents/agentStatus'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { storedEvent } from './helpers/fixtures'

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
