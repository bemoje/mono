/**
 * What the site says of an agent in its state at a time (`agentStateAt` of src/agents/agentStatus.ts): its pill, its
 * tone and its title. Pure.
 */
import type { AgentState } from '../../../src/agents/agentStatus'
import type { SiteAgent } from '../../../src/server/siteFacts'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { Tone } from './look'
import { agentStateAt } from '../../../src/agents/agentStatus'
import { whenWords } from './times'

/** An agent's pill and tone, by its state. */
export const AGENT_LOOK: Readonly<Record<AgentState, { readonly pill: string; readonly tone: Tone }>> = {
  'at-work': { pill: 'at work', tone: 'run' },
  'reported': { pill: 'reported', tone: 'done' },
  'ended': { pill: 'no report', tone: 'quiet' },
}

/**
 * What an agent is about: at work, what it does now, else what it did last; reported, its report; ended, that it ended
 * without a report, its last sign and what it was doing.
 *
 * @param now - Milliseconds since the epoch.
 */
export function agentTitle(agent: SiteAgent, facts: SiteFacts, now: number): string {
  const state = agentStateAt(agent, now)
  const live = facts.live[agent.id]
  if (state === 'reported') {
    return agent.did ?? 'reported'
  }
  if (state === 'ended') {
    const wasDoing = live?.doing?.what ?? live?.did?.what ?? agent.what
    return `Ended without a report, its last sign ${whenWords(now, agent.lastSignAt)}${wasDoing ? `: ${wasDoing}` : ''}`
  }
  const last = live?.did ? `Last: ${live.did.what}` : undefined
  return live?.doing?.what ?? last ?? agent.what ?? 'no sign of life yet'
}
