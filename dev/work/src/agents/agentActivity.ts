import type { AgentStep } from './agentSteps'
import type { LastSignOfLife } from './agentStatus'

/** Where an agent works and when it was last seen, as the hooks around its tool calls write it. */
export type AgentActivity = {
  /** When this was written, but for the step, which may be newer. */
  readonly at: string
  /** Its worktree, from the main checkout, with `/`; empty for one that works in the main checkout. */
  readonly worktree: string
  /** The step that runs now, as the hooks around its tool calls last left it. */
  readonly step?: AgentStep
  /** When its start hook last ran: at its first start, and again each time it is sent on. */
  readonly startedAt?: string
}

/** The signs of life of agents as their rows say them, by agent. */
export function signsOfLifeIn(activity: Readonly<Record<string, AgentActivity>>): LastSignOfLife {
  return (agent) => {
    const row = activity[agent]
    return (
      row && {
        at: lastSignAtOf(row),
        worktree: row.worktree,
        ...(row.startedAt ? { startedAt: row.startedAt } : {}),
      }
    )
  }
}

/** When an agent last gave a sign of life: its row was written, or its step began. */
export function lastSignAtOf({ at, step }: Pick<AgentActivity, 'at' | 'step'>): string {
  return step && step.since > at ? step.since : at
}

/**
 * The row of an agent to save, of the row saved before and the one given: the
 * hooks before and after one short command run at the same time, and the one
 * that began first may end last.
 */
export function activityAfterSave(previous: AgentActivity | undefined, saved: AgentActivity): AgentActivity {
  const kept = activityToKeep(previous, saved)
  // Only what saves a step or a start changes it: a row made from an older one
  // holds an older one
  const step = previous?.step ? { step: previous.step } : {}
  const started = previous?.startedAt ? { startedAt: previous.startedAt } : {}
  return { ...kept, ...step, ...started }
}

// Of two rows of an agent written at once, the one to keep: one in a worktree
// over one in the main checkout (a call that shows no worktree is made from the
// row before it), else the newer
function activityToKeep(previous: AgentActivity | undefined, saved: AgentActivity): AgentActivity {
  if (previous && Boolean(previous.worktree) !== Boolean(saved.worktree)) {
    return previous.worktree ? previous : saved
  }
  return !previous || previous.at <= saved.at ? saved : previous
}
