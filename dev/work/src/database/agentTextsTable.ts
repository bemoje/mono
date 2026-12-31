import { databaseExists } from './database'
import { withDatabase } from './database'

// The most of a brief or a report that is kept: far more than either is
const TEXT_MAX_CHARACTERS = 256 * 1024

/**
 * A sub agent's brief and its whole last message, kept for the site: the events
 * keep only the start of the report and nothing of the brief. A session wrote
 * them: they are kept and given back as text, and nothing in them is run. Each
 * is capped. They are deleted with the agent's activity, a week after it was
 * last written; those of an agent with none, a week after they were.
 */
export type AgentTexts = {
  /** What the lead sent it with: the prompt of the call that started it. */
  readonly brief?: string
  /** Its last message when it stopped, the newest when it stopped more than once. */
  readonly report?: string
  /** When either was last kept. */
  readonly at: string
}

/** Which texts of an agent are kept. */
export type TextFlags = { readonly brief: boolean; readonly report: boolean }

type AgentTextKind = 'brief' | 'report'

/**
 * Saves an agent's brief or report, in place of the one kept before.
 */
export function saveAgentText(
  mainCheckout: string,
  saved: { readonly agent: string; readonly kind: AgentTextKind; readonly text: string },
  /** Milliseconds since 1970. */
  now: number = Date.now()
): void {
  const insertSql =
    saved.kind === 'brief'
      ? 'INSERT INTO agent_texts (agent, brief, at) VALUES (?, ?, ?) ON CONFLICT (agent) DO UPDATE SET brief = excluded.brief, at = excluded.at'
      : 'INSERT INTO agent_texts (agent, report, at) VALUES (?, ?, ?) ON CONFLICT (agent) DO UPDATE SET report = excluded.report, at = excluded.at'
  withDatabase(mainCheckout, (db) => {
    db.prepare(insertSql).run(saved.agent, cappedAgentText(saved.text), new Date(now).toISOString())
  })
}

/** A text of a sub agent as it is kept: cut at far more than a brief or a report is, saying so. */
export function cappedAgentText(text: string): string {
  return text.length > TEXT_MAX_CHARACTERS
    ? `${text.slice(0, TEXT_MAX_CHARACTERS)}\n\n(cut here: ${text.length - TEXT_MAX_CHARACTERS} characters more)`
    : text
}

/** An agent's brief and report, or none when neither is kept. */
export function readAgentTexts(mainCheckout: string, agent: string): AgentTexts | undefined {
  if (!databaseExists(mainCheckout)) {
    return undefined
  }
  const row = withDatabase(mainCheckout, (db) => {
    return db.prepare('SELECT brief, report, at FROM agent_texts WHERE agent = ?').get(agent)
  })
  if (!row) {
    return undefined
  }
  const { brief, report, at } = row
  return {
    ...(typeof brief === 'string' ? { brief } : {}),
    ...(typeof report === 'string' ? { report } : {}),
    at: String(at),
  }
}

/** Which texts are kept of each agent that has any, by agent: what the site is told of them, not the texts. */
export function keptTextFlagsByAgent(mainCheckout: string): Map<string, TextFlags> {
  if (!databaseExists(mainCheckout)) {
    return new Map()
  }
  const rows = withDatabase(mainCheckout, (db) => {
    return db
      .prepare('SELECT agent, brief IS NOT NULL AS brief, report IS NOT NULL AS report FROM agent_texts')
      .all()
  })
  return new Map(
    rows.map((row) => {
      return [String(row.agent), { brief: row.brief === 1, report: row.report === 1 }]
    })
  )
}
