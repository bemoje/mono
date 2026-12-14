/**
 * The table `agent_dids`: what each agent did, one row for each time a tool call of it ended (the `did` of its row of
 * `live`, ./liveTable.ts, which keeps only the newest). The newest `DIDS_KEPT_PER_AGENT` of an agent are kept: the list
 * of one long run (a call every few seconds) stays as large as the site can show at once, and what the site is sent
 * with every change stays small. They go with the agent's row of `live`, a week after it was last written.
 */
import type { AgentActivity } from '../agents/agentActivity'
import { databaseExists } from './database'
import { withDatabase } from './database'

/** The most of an agent's earlier doings that are kept. */
export const DIDS_KEPT_PER_AGENT = 100

/** What an agent did, and when. */
export type AgentDid = NonNullable<AgentActivity['did']>

/** Saves what an agent did, and deletes the doings it did before the newest `DIDS_KEPT_PER_AGENT`. */
export function saveAgentDid(
  mainCheckout: string,
  saved: { readonly agent: string; readonly did: AgentDid }
): void {
  withDatabase(mainCheckout, (db) => {
    db.prepare('INSERT INTO agent_dids (agent, what, at) VALUES (?, ?, ?)').run(
      saved.agent,
      saved.did.what,
      saved.did.at
    )
    db.prepare(
      'DELETE FROM agent_dids WHERE agent = ? AND seq NOT IN (SELECT seq FROM agent_dids WHERE agent = ? ORDER BY seq DESC LIMIT ?)'
    ).run(saved.agent, saved.agent, DIDS_KEPT_PER_AGENT)
  })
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
