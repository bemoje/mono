/**
 * The table `live`: what each agent at work is doing, one row an agent (../agents/agentActivity.ts makes it). It changes
 * every few seconds, far more often than an event is recorded, so it has a table of its own. An agent's row is written
 * only by the hook that runs for that agent's own tool calls (../hooks/agentToolCall.ts).
 */
import type { AgentActivity } from '../agents/agentActivity'
import { databaseExists } from './database'
import { deleteTextsOfGoneAgents } from './agentTextsTable'
import { inWriteTransaction } from './database'
import { activityToKeep } from '../agents/agentActivity'
import { withDatabase } from './database'
import { mergedWrittenFiles } from '../agents/agentActivity'

/** A row not written for this long is deleted. */
const ACTIVITY_KEPT_MS = 7 * 24 * 60 * 60 * 1000

/** An agent's row as it was last written, or none. */
export function readAgentActivity(mainCheckout: string, agent: string): AgentActivity | undefined {
  if (!databaseExists(mainCheckout)) {
    return undefined
  }
  return withDatabase(mainCheckout, (db) => {
    return parseActivityRow(db.prepare('SELECT entry FROM live WHERE agent = ?').get(agent))
  })
}

/** Every agent's row, by agent: what the site shows of the agents at work. */
export function readAllAgentActivity(mainCheckout: string): Record<string, AgentActivity> {
  if (!databaseExists(mainCheckout)) {
    return {}
  }
  return withDatabase(mainCheckout, (db) => {
    const rows = db.prepare('SELECT agent, entry FROM live ORDER BY agent').all()
    return Object.fromEntries(
      rows.map((row) => {
        return [String(row.agent), JSON.parse(String(row.entry)) as AgentActivity]
      })
    )
  })
}

/**
 * Saves an agent's row, and deletes every row not written for a week before `now`, with the texts of the agents that
 * have none (./agentTextsTable.ts). A row newer than the one given stays (`activityToKeep`): the hooks before and after one
 * short command of an agent run at the same time, and the one that began first (before the command) may end last.
 * The files either says were `written` are kept: those of the main checkout are known only so.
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
      const before = parseActivityRow(db.prepare('SELECT entry FROM live WHERE agent = ?').get(saved.agent))
      const newer = activityToKeep(before, saved.activity)
      const written = mergedWrittenFiles(before, saved.activity)
      db.prepare(
        'INSERT INTO live (agent, entry) VALUES (?, ?) ON CONFLICT (agent) DO UPDATE SET entry = excluded.entry'
      ).run(saved.agent, JSON.stringify(written.length > 0 ? { ...newer, written } : newer))
      const oldest = new Date(now - ACTIVITY_KEPT_MS).toISOString()
      db.prepare("DELETE FROM live WHERE json_extract(entry, '$.at') < ?").run(oldest)
      deleteTextsOfGoneAgents(db, oldest)
    })
  })
}

function parseActivityRow(row: Record<string, unknown> | undefined): AgentActivity | undefined {
  return row === undefined ? undefined : (JSON.parse(String(row.entry)) as AgentActivity)
}
