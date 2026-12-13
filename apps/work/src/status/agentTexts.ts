/**
 * A sub agent's brief and its whole last message, by its ID, for the site: the events keep only the first 500
 * characters of the report and nothing of the brief. A session wrote them: they are kept and given back as text, and
 * nothing in them is run. Each is cut at `TEXT_MOST` characters. They go with the agent's live entry, a week after it
 * was last written (./statusLive.ts); those of an agent with no entry a week after they were.
 */
import type { DatabaseSync } from 'node:sqlite'
import { hasWorkDb } from '../events/workDb'
import { withWorkDb } from '../events/workDb'

/** The most of a brief or a report that is kept: far more than either is. */
const TEXT_MOST = 256 * 1024

export type AgentTexts = {
  /** What the lead sent it with: the `prompt` of its `Agent` call. */
  readonly brief?: string
  /** Its last message when it stopped, the newest when it stopped more than once. */
  readonly report?: string
  /** When either was last kept. */
  readonly at: string
}

type AgentText = 'brief' | 'report'

function cut(text: string): string {
  return text.length > TEXT_MOST
    ? `${text.slice(0, TEXT_MOST)}\n\n(cut here: ${text.length - TEXT_MOST} characters more)`
    : text
}

/** Keeps an agent's brief or report, in place of the one kept before. */
export function keepAgentText(
  main: string,
  agent: string,
  text: { kind: AgentText; said: string },
  now = new Date()
) {
  const insert =
    text.kind === 'brief'
      ? 'INSERT INTO agent_texts (agent, brief, at) VALUES (?, ?, ?) ON CONFLICT (agent) DO UPDATE SET brief = excluded.brief, at = excluded.at'
      : 'INSERT INTO agent_texts (agent, report, at) VALUES (?, ?, ?) ON CONFLICT (agent) DO UPDATE SET report = excluded.report, at = excluded.at'
  withWorkDb(main, (db) => {
    db.prepare(insert).run(agent, cut(text.said), now.toISOString())
  })
}

/**
 * An agent's brief and report, or none when neither is kept.
 *
 * @public For `GET /api/agent`, task 4 of w-3. Take the tag out when it reads this.
 */
export function readAgentTexts(main: string, agent: string): AgentTexts | undefined {
  if (!hasWorkDb(main)) {
    return undefined
  }
  const row = withWorkDb(main, (db) => {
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
export function keptAgentTexts(main: string): Map<string, { brief: boolean; report: boolean }> {
  if (!hasWorkDb(main)) {
    return new Map()
  }
  const rows = withWorkDb(main, (db) => {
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

/** Removes the texts kept before `oldest` of every agent that has no live entry: it went, or never had one. */
export function dropTextsOfGoneAgents(db: DatabaseSync, oldest: string): void {
  db.prepare('DELETE FROM agent_texts WHERE at < ? AND agent NOT IN (SELECT agent FROM live)').run(oldest)
}
