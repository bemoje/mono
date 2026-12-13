/**
 * An agent's last sign of life, and what it says of it: an agent at work that showed none for `quietMs` is quiet.
 * Pure.
 */
import type { SiteAgent } from '../../../src/server/siteFacts'
import type { SiteFacts } from '../../../src/server/siteFacts'

/** When an agent last showed a sign of life (ISO): the last row of its activity, else when it joined. */
export function lastSignOf(agent: Pick<SiteAgent, 'id' | 'joinedAt'>, facts: SiteFacts): string {
  return facts.live[agent.id]?.at ?? agent.joinedAt
}

/**
 * Whether no sign of life came since `signAt` (ISO) for `quietMs`.
 *
 * @param now - Milliseconds since the epoch.
 */
export function isQuietSince(signAt: string, facts: SiteFacts, now: number): boolean {
  return now - Date.parse(signAt) > facts.quietMs
}

/**
 * Whether an agent showed no sign of life for `quietMs`.
 *
 * @param now - Milliseconds since the epoch.
 */
export function isAgentQuiet(agent: Pick<SiteAgent, 'id' | 'joinedAt'>, facts: SiteFacts, now: number): boolean {
  return isQuietSince(lastSignOf(agent, facts), facts, now)
}

/** What an agent at work is about: what it does now, else what it did last; a quiet one the other way round. */
export function agentTitle(agent: SiteAgent, facts: SiteFacts, isQuiet: boolean): string {
  const live = facts.live[agent.id]
  const doing = live?.doing?.what
  const last = live?.did ? `Last: ${live.did.what}` : undefined
  return (isQuiet ? (last ?? doing) : (doing ?? last)) ?? agent.what ?? 'no sign of life yet'
}
