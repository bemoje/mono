import type { AgentActivity } from '../agents/agentActivity'
import type { DatabaseSync } from 'node:sqlite'
import { databaseExists } from './database'
import { withDatabase } from './database'

// The page of a work shows the two steps before the one that runs
const DIDS_KEPT_PER_AGENT = 2

/** What an agent did, and when. */
export type AgentDid = NonNullable<AgentActivity['did']>

/**
 * Saves a step of an agent that is over, and deletes all but its two newest. They are deleted with the agent's
 * activity, a week after it was last written.
 */
export function insertAgentDid(db: DatabaseSync, saved: { readonly agent: string; readonly did: AgentDid }): void {
  db.prepare('INSERT INTO agent_dids (agent, what, at) VALUES (?, ?, ?)').run(
    saved.agent,
    saved.did.what,
    saved.did.at
  )
  db.prepare(
    'DELETE FROM agent_dids WHERE agent = ? AND seq NOT IN (SELECT seq FROM agent_dids WHERE agent = ? ORDER BY seq DESC LIMIT ?)'
  ).run(saved.agent, saved.agent, DIDS_KEPT_PER_AGENT)
}

/** What each agent that has any kept did, by agent, the newest first. */
export function readAllAgentDids(mainCheckout: string): Record<string, AgentDid[]> {
  if (!databaseExists(mainCheckout)) {
    return {}
  }
  const rows = withDatabase(mainCheckout, (db) => {
    return db.prepare('SELECT agent, what, at FROM agent_dids ORDER BY at DESC, seq DESC').all()
  })
  const byAgent: Record<string, AgentDid[]> = {}
  for (const row of rows) {
    const agent = String(row.agent)
    const dids = byAgent[agent] ?? []
    byAgent[agent] = dids
    dids.push({ what: String(row.what), at: String(row.at) })
  }
  return byAgent
}
