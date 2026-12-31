import { databaseExists } from './database'
import { withDatabase } from './database'
import { cappedAgentText } from './agentTextsTable'

/** What the lead told a sub agent while it ran or after, and when. */
export type AgentMessage = { readonly text: string; readonly at: string }

/**
 * Keeps what the lead told an agent, capped as a brief is. The messages of an agent are deleted with its activity, a
 * week after it was last written.
 */
export function saveAgentMessage(
  mainCheckout: string,
  saved: { readonly agent: string; readonly text: string },
  /** Milliseconds since 1970. */
  now: number = Date.now()
): void {
  withDatabase(mainCheckout, (db) => {
    db.prepare('INSERT INTO agent_messages (agent, text, at) VALUES (?, ?, ?)').run(
      saved.agent,
      cappedAgentText(saved.text),
      new Date(now).toISOString()
    )
  })
}

/** What an agent was told, the oldest first. */
export function readAgentMessages(mainCheckout: string, agent: string): AgentMessage[] {
  if (!databaseExists(mainCheckout)) {
    return []
  }
  const rows = withDatabase(mainCheckout, (db) => {
    return db.prepare('SELECT text, at FROM agent_messages WHERE agent = ? ORDER BY seq').all(agent)
  })
  return rows.map((row) => {
    return { text: String(row.text), at: String(row.at) }
  })
}

/** How many messages each agent that was told anything has, by agent. */
export function countAgentMessages(mainCheckout: string): Map<string, number> {
  if (!databaseExists(mainCheckout)) {
    return new Map()
  }
  const rows = withDatabase(mainCheckout, (db) => {
    return db.prepare('SELECT agent, COUNT(*) AS count FROM agent_messages GROUP BY agent').all()
  })
  return new Map(
    rows.map((row) => {
      return [String(row.agent), Number(row.count)]
    })
  )
}
