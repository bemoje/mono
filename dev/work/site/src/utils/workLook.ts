import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteHold } from '../../../src/server/siteFacts'
import type { SiteWorkOrTask } from '../../../src/server/siteFacts'
import type { SiteSubtask } from '../../../src/server/siteFacts'
import type { Mark } from './look'
import type { Tone } from './look'
import { agentStateAt } from '../../../src/agents/agentStatus'
import { isHoldDue } from '../../../src/works/holds'
import { shortenedText } from '../../../src/shortenedText'

export type WorkAgentState = 'run' | 'ended' | 'idle'

/** A work's subtasks done, of all its plan's. */
export type SubtaskProgress = { readonly done: number; readonly all: number }

/**
 * Run while an agent of it is running; ended when none is and one ended without a report; else idle.
 */
export function workAgentState(
  work: SiteWorkOrTask,
  /** Milliseconds since the epoch. */
  now: number
): WorkAgentState {
  const states = work.agents.map((agent) => {
    return agentStateAt(agent, now)
  })
  if (states.includes('running')) {
    return 'run'
  }
  return states.includes('ended') ? 'ended' : 'idle'
}

/**
 * A work's mark as it is now; a ring while the facts are not there yet.
 */
export function workMarkNow(
  work: SiteWorkOrTask,
  facts: SiteFacts | undefined,
  /** Milliseconds since the epoch. */
  now: number
): { readonly mark: Mark; readonly toneClass: string } {
  return workMark(facts ? workAgentState(work, now) : 'idle')
}

/**
 * A work's agents in words: how many, and of them how many are running and how many ended without a report.
 */
export function workAgentsWords(
  work: SiteWorkOrTask,
  /** Milliseconds since the epoch. */
  now: number
): string {
  const states = work.agents.map((agent) => {
    return agentStateAt(agent, now)
  })
  if (states.length === 0) {
    return 'none'
  }
  const running = states.filter((state) => {
    return state === 'running'
  }).length
  const ended = states.filter((state) => {
    return state === 'ended'
  }).length
  if (running + ended === 0) {
    return `${states.length}, all reported`
  }
  const counts = [running ? `${running} running` : '', ended ? `${ended} ended without a report` : '']
  return [String(states.length), ...counts.filter(Boolean)].join(', ')
}

// The tone of a work by its agents' state.
const TONE_OF_STATE: Readonly<Record<WorkAgentState, Tone>> = { run: 'run', ended: 'quiet', idle: 'idle' }

// A work's mark in the top bar and the Works tab: a dot while an agent is
// running or ended without a report, else a ring.
function workMark(state: WorkAgentState): { readonly mark: Mark; readonly toneClass: string } {
  return { mark: state === 'idle' ? 'ring' : 'dot', toneClass: `c-${TONE_OF_STATE[state]}` }
}

/** Subtasks done of all; none for a task, and for a work with no definition. */
export function subtaskProgress(work: SiteWorkOrTask): SubtaskProgress | undefined {
  return work.kind === 'task' || work.subtasks.length === 0
    ? undefined
    : {
        done: work.subtasks.filter((subtask) => {
          return subtask.state === 'done'
        }).length,
        all: work.subtasks.length,
      }
}

/** The share of a work's subtasks done, as the width of its bar. */
export function progressWidth(progress: SubtaskProgress | undefined): string {
  return progress ? `${Math.round((progress.done / progress.all) * 100)}%` : '0%'
}

/**
 * What a work's pill says, and how it is drawn: running, no report, on hold, blocked, all done, open; a closed work
 * says how it closed.
 */
export function workLook(
  work: SiteWorkOrTask,
  state: WorkAgentState,
  /** Its subtasks done of all; none when it has no plan. */
  progress: SubtaskProgress | undefined
): { readonly pill: string; readonly tone: Tone; readonly mark: Mark } {
  if (work.closed) {
    return { pill: work.closed.outcome === 'done' ? 'done' : 'given up', tone: 'done', mark: 'dot' }
  }
  if (state !== 'idle') {
    return state === 'run'
      ? { pill: 'running', tone: 'run', mark: 'dot' }
      : { pill: 'no report', tone: 'quiet', mark: 'dot' }
  }
  if (work.hold) {
    return { pill: 'on hold', tone: 'idle', mark: 'ring' }
  }
  if (work.blockedOn.length > 0) {
    return { pill: 'blocked', tone: 'quiet', mark: 'dot' }
  }
  return progress && progress.done === progress.all
    ? { pill: 'all done', tone: 'done', mark: 'dot' }
    : { pill: 'open', tone: 'idle', mark: 'ring' }
}

/**
 * A work's stage in the words of its row: `its plan`, `subtask 2` (its count of subtasks done stands beside), `your
 * review`, `ready to close`; none once closed.
 */
export function stageWords(work: SiteWorkOrTask): string {
  if (work.kind === 'task') {
    return ''
  }
  const { stage } = work
  switch (stage.kind) {
    case 'on-hold': {
      return 'on hold'
    }
    case 'no-definition': {
      return 'no definition'
    }
    case 'plan': {
      return 'its plan'
    }
    case 'subtask': {
      return stage.subtask.kind === 'owner-review' ? 'your review' : `subtask ${stage.subtask.n}`
    }
    case 'ready-to-close': {
      return 'ready to close'
    }
    case 'closed': {
      return ''
    }
  }
}

// The most of what a hold waits on that a row keeps
const HOLD_WORDS_MAX_LENGTH = 48

/** Until what a held work or task waits, in the words of its row: `until 2026-12-19, due`. */
export function holdWords(
  hold: SiteHold,
  /** Milliseconds since the epoch. */
  now: number
): string {
  return `until ${shortenedText(hold.until, HOLD_WORDS_MAX_LENGTH)}${isHoldDue(hold, now) ? ', due' : ''}`
}

/** What a work with no definition is to do: its spec's subtasks made one. */
export const NO_DEFINITION_WORDS =
  'Its spec gives its subtasks: a "### Subtask N: <title> (<kind>, <model>)" line for each, at least build, review and "(gate: yarn prepush)", with tests before the gate when there is something to test, in that order.'

/** A subtask's model, or the gate it runs, as its definition says them. */
export function subtaskModelWords(subtask: SiteSubtask): string {
  if (subtask.gate) {
    return `gate: yarn ${subtask.gate}`
  }
  return subtask.model ?? ''
}
