/** What a work's mark in the top bar and its row say: an agent running, one that ended without a report, or none. */
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteWork } from '../../../src/server/siteFacts'
import type { SiteSubtask } from '../../../src/server/siteFacts'
import type { Mark } from './look'
import type { Tone } from './look'
import { agentStateAt } from '../../../src/agents/agentStatus'

export type WorkAgentState = 'run' | 'ended' | 'idle'

/** A work's subtasks done, of all its plan's. */
export type SubtaskProgress = { readonly done: number; readonly all: number }

/**
 * Run while an agent of it is running; ended when none is and one ended without a report; else idle.
 *
 * @param now - Milliseconds since the epoch.
 */
export function workAgentState(work: SiteWork, now: number): WorkAgentState {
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
 *
 * @param now - Milliseconds since the epoch.
 */
export function workMarkNow(
  work: SiteWork,
  facts: SiteFacts | undefined,
  now: number
): { readonly mark: Mark; readonly toneClass: string } {
  return workMark(facts ? workAgentState(work, now) : 'idle')
}

/**
 * A work's agents in words: how many, and of them how many are running and how many ended without a report.
 *
 * @param now - Milliseconds since the epoch.
 */
export function workAgentsWords(work: SiteWork, now: number): string {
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

/** The tone of a work by its agents' state. */
const TONE_OF_STATE: Readonly<Record<WorkAgentState, Tone>> = { run: 'run', ended: 'quiet', idle: 'idle' }

/** A work's mark in the top bar and the Works tab: a dot while an agent is running or ended without a report, else a ring. */
function workMark(state: WorkAgentState): { readonly mark: Mark; readonly toneClass: string } {
  return { mark: state === 'idle' ? 'ring' : 'dot', toneClass: `c-${TONE_OF_STATE[state]}` }
}

/** Subtasks done of all; none when the work has no plan. */
export function subtaskProgress(work: SiteWork): SubtaskProgress | undefined {
  return work.subtasks.length === 0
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
 * What a work's pill says, and how it is drawn: running, no report, all done, open; a closed work says how it closed.
 *
 * @param progress - Its subtasks done of all (`subtaskProgress`); none when it has no plan.
 */
export function workLook(
  work: SiteWork,
  state: WorkAgentState,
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
  return progress && progress.done === progress.all
    ? { pill: 'all done', tone: 'done', mark: 'dot' }
    : { pill: 'open', tone: 'idle', mark: 'ring' }
}

/**
 * A work's stage in the words of its row: `subtask 2` (its count of subtasks done stands beside), `review`, `your review`,
 * `tests`, `ready to close`; none once closed.
 */
export function stageWords(work: SiteWork): string {
  const { stage } = work
  switch (stage.kind) {
    case 'no-definition': {
      return work.plan ? 'no definition' : 'no plan yet'
    }
    case 'plan-approval': {
      return 'your yes to the plan'
    }
    case 'subtask': {
      return `subtask ${stage.subtask.n}`
    }
    case 'review': {
      return 'review'
    }
    case 'owner-review': {
      return 'your review'
    }
    case 'tests': {
      return 'tests'
    }
    case 'ready-to-close': {
      return 'ready to close'
    }
    case 'closed': {
      return ''
    }
  }
}

/** The reviews a work's definition has, in words; none when it has no definition. */
export function reviewWords(work: SiteWork): string {
  const { definition } = work
  if (!definition) {
    return ''
  }
  const reviews = [definition.claudeReview ? 'Claude review' : '', definition.ownerReview ? 'your review' : '']
  return reviews.filter(Boolean).join(' and ') || 'none'
}

/** What a work with no definition is to do: fill in the head of its plan. */
export const NO_DEFINITION_WORDS =
  'Fill in the head of its plan: a "### Task N: <title> (<model>)" line for each subtask, and "- Claude review: yes" or "- Owner review: yes" for a review it has.'

/** A subtask's model, and its split reason from the second subtask on, as the plan's head says them. */
export function subtaskModelWords(subtask: SiteSubtask): string {
  if (!subtask.model) {
    return ''
  }
  return subtask.split ? `${subtask.model}, split: ${subtask.split}` : subtask.model
}
