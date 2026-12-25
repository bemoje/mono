/**
 * The table `live`: what each agent running is doing, one row an agent (../agents/agentActivity.ts makes it). It changes
 * every few seconds, far more often than an event is recorded, so it has a table of its own. An agent's row is written
 * only by the hook that runs for that agent's own tool calls (../hooks/agentToolCall.ts). A row not written for a
 * week goes, and with it the agent's texts (./agentTextsTable.ts) and what it did (./agentDidsTable.ts).
 */
import type { AgentActivity } from '../agents/agentActivity'
import type { DatabaseSync } from 'node:sqlite'
import { activityAfterSave } from '../agents/agentActivity'
import { databaseExists } from './database'
import { daysToMs } from '@bemoje/date/daysToMs'
import { inWriteTransaction } from './database'
import { withDatabase } from './database'

/** A row not written for this long is deleted. */
const ACTIVITY_KEPT_MS = daysToMs(7)

/** An agent's row as it was last written, or none. */
export function readAgentActivity(mainCheckout: string, agent: string): AgentActivity | undefined {
  if (!databaseExists(mainCheckout)) {
    return undefined
  }
  return withDatabase(mainCheckout, (db) => {
    return selectActivity(db, agent)
  })
}

/** Every agent's row, by agent: what the site shows of the agents running. */
export function readAllAgentActivity(mainCheckout: string): Record<string, AgentActivity> {
  if (!databaseExists(mainCheckout)) {
    return {}
  }
  return withDatabase(mainCheckout, (db) => {
    const rows = db.prepare('SELECT agent, entry FROM live ORDER BY agent').all()
    return Object.fromEntries(
      rows.map((row) => {
        return [String(row.agent), parseActivityRow(row)]
      })
    )
  })
}

/**
 * Saves an agent's row as `activityAfterSave` makes it of the row before and the one given, and deletes every row not
 * written for a week before `now`, with the texts and doings of the agents that have none.
 *
 * @param now - Milliseconds since 1970.
 */
export function saveAgentActivityAndPrune(
  mainCheckout: string,
  saved: { readonly agent: string; readonly activity: AgentActivity },
  now = Date.now()
): void {
  withDatabase(mainCheckout, (db) => {
    inWriteTransaction(db, () => {
      const activity = activityAfterSave(selectActivity(db, saved.agent), saved.activity)
      db.prepare(
        'INSERT INTO live (agent, entry) VALUES (?, ?) ON CONFLICT (agent) DO UPDATE SET entry = excluded.entry'
      ).run(saved.agent, JSON.stringify(activity))
      deleteOldActivityTextsAndDids(db, new Date(now - ACTIVITY_KEPT_MS).toISOString())
    })
  })
}

function selectActivity(db: DatabaseSync, agent: string): AgentActivity | undefined {
  const row = db.prepare('SELECT entry FROM live WHERE agent = ?').get(agent)
  return row === undefined ? undefined : parseActivityRow(row)
}

function parseActivityRow(row: Record<string, unknown>): AgentActivity {
  // The cast holds because only `saveAgentActivityAndPrune` writes a row, of an `AgentActivity`
  return JSON.parse(String(row.entry)) as AgentActivity
}

/**
 * Deletes the rows written before `oldest` (ISO), and the texts and doings kept before it of every agent that has no
 * row: it went, or never had one.
 */
function deleteOldActivityTextsAndDids(db: DatabaseSync, oldest: string): void {
  db.prepare("DELETE FROM live WHERE json_extract(entry, '$.at') < ?").run(oldest)
  db.prepare('DELETE FROM agent_texts WHERE at < ? AND agent NOT IN (SELECT agent FROM live)').run(oldest)
  db.prepare('DELETE FROM agent_dids WHERE at < ? AND agent NOT IN (SELECT agent FROM live)').run(oldest)
}
