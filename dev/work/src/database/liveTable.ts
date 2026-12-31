import type { AgentActivity } from '../agents/agentActivity'
import type { DatabaseSync } from 'node:sqlite'
import type { StepChange } from '../agents/agentSteps'
import { stepAfter } from '../agents/agentSteps'
import { activityAfterSave } from '../agents/agentActivity'
import { waitCommandsAfter } from '../agents/agentActivity'
import type { AgentStep } from '../agents/agentSteps'
import { insertAgentDid } from './agentDidsTable'
import { databaseExists } from './database'
import { daysToMs } from '@bemoje/date/daysToMs'
import { inWriteTransaction } from './database'
import { withDatabase } from './database'

// A row not written for this long is deleted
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
 * Saves what an agent is doing, made of its row before and the one given, and
 * deletes every row not written for a week before `now`, with the texts and
 * doings of the agents that have none. It changes every few seconds, far more
 * often than an event is recorded, so it has a table of its own. An agent's row
 * is written only by the hook that runs for that agent's own tool calls.
 */
export function saveAgentActivityAndPrune(
  mainCheckout: string,
  saved: { readonly agent: string; readonly activity: AgentActivity; readonly change?: StepChange },
  /** Milliseconds since 1970. */
  now: number = Date.now()
): void {
  withDatabase(mainCheckout, (db) => {
    inWriteTransaction(db, () => {
      const previous = selectActivity(db, saved.agent)
      const activity = activityAfterSave(previous, saved.activity)
      const changed = saved.change ? rowAfter(activity, saved.change) : activity
      upsertActivity(db, saved.agent, changed)
      if (saved.change) {
        keepEndedStep(db, saved.agent, { before: previous?.step, after: changed.step, at: saved.change.at })
      }
      deleteOldActivityTextsAndDids(db, new Date(now - ACTIVITY_KEPT_MS).toISOString())
    })
  })
}

/**
 * Saves only the step of an agent, for a hook that asks git nothing. An agent with no row gets an empty one. The row's
 * time of writing stays: a row that git is still being asked for is older than this step, and must not lose to it.
 */
export function saveAgentStep(mainCheckout: string, agent: string, change: StepChange): void {
  updateActivity(mainCheckout, { agent, at: change.at }, (row) => {
    return rowAfter(row, change)
  })
}

/** Saves that an agent starts, at first or sent on: it thinks, whatever call it was at before. */
export function saveAgentStart(mainCheckout: string, agent: string, at: string): void {
  updateActivity(mainCheckout, { agent, at }, (row) => {
    return { ...row, startedAt: at, step: { call: '', since: at } }
  })
}

function rowAfter(row: AgentActivity, change: StepChange): AgentActivity {
  const waitCommands = waitCommandsAfter(row.waitCommands ?? [], change)
  return {
    ...row,
    step: stepAfter(row.step, change),
    ...(waitCommands.length > 0 ? { waitCommands } : {}),
  }
}

// Changes an agent's row in one transaction, an empty one written `at` when it
// has none
function updateActivity(
  mainCheckout: string,
  { agent, at }: { readonly agent: string; readonly at: string },
  change: (row: AgentActivity) => AgentActivity
): void {
  withDatabase(mainCheckout, (db) => {
    inWriteTransaction(db, () => {
      const row = selectActivity(db, agent) ?? { at, worktree: '' }
      const changed = change(row)
      upsertActivity(db, agent, changed)
      keepEndedStep(db, agent, { before: row.step, after: changed.step, at })
    })
  })
}

// A tool call that was the step, and no more is: the agent thinks again, or
// another call of it is the step now
function keepEndedStep(
  db: DatabaseSync,
  agent: string,
  step: { readonly before?: AgentStep | undefined; readonly after?: AgentStep | undefined; readonly at: string }
): void {
  const { before, after, at } = step
  if (before?.what !== undefined && (after?.what === undefined || after.call !== before.call)) {
    insertAgentDid(db, { agent, did: { what: before.what, at } })
  }
}

function upsertActivity(db: DatabaseSync, agent: string, activity: AgentActivity): void {
  db.prepare(
    'INSERT INTO live (agent, entry) VALUES (?, ?) ON CONFLICT (agent) DO UPDATE SET entry = excluded.entry'
  ).run(agent, JSON.stringify(activity))
}

function selectActivity(db: DatabaseSync, agent: string): AgentActivity | undefined {
  const row = db.prepare('SELECT entry FROM live WHERE agent = ?').get(agent)
  return row === undefined ? undefined : parseActivityRow(row)
}

function parseActivityRow(row: Readonly<Record<string, unknown>>): AgentActivity {
  // The cast holds because a row is only ever written from an agent's activity
  return JSON.parse(String(row.entry)) as AgentActivity
}

// Deletes the rows written before `oldest` (ISO), and the texts, doings and
// messages kept before it of every agent with no row: it went, or had none
function deleteOldActivityTextsAndDids(db: DatabaseSync, oldest: string): void {
  db.prepare("DELETE FROM live WHERE json_extract(entry, '$.at') < ?").run(oldest)
  db.prepare('DELETE FROM agent_texts WHERE at < ? AND agent NOT IN (SELECT agent FROM live)').run(oldest)
  db.prepare('DELETE FROM agent_dids WHERE at < ? AND agent NOT IN (SELECT agent FROM live)').run(oldest)
  db.prepare('DELETE FROM agent_messages WHERE at < ? AND agent NOT IN (SELECT agent FROM live)').run(oldest)
}
