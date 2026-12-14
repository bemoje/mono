/** What a piece's mark in the top bar and its row say: an agent at work, quiet, or none. */
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SitePiece } from '../../../src/server/siteFacts'
import type { SiteTask } from '../../../src/server/siteFacts'
import type { Mark } from './look'
import type { Tone } from './look'
import { isAgentQuiet } from './agentSign'

export type PieceAgentState = 'run' | 'quiet' | 'idle'

/** A piece's tasks done, of all its plan's. */
export type TaskProgress = { readonly done: number; readonly all: number }

/**
 * At work while an agent that has not reported showed a sign of life within `quietMs`; quiet when it showed none.
 *
 * @param now - Milliseconds since the epoch.
 */
export function pieceAgentState(piece: SitePiece, site: SiteFacts, now: number): PieceAgentState {
  const unreported = piece.agents.filter((agent) => {
    return !agent.reported
  })
  if (unreported.length === 0) {
    return 'idle'
  }
  const isAlive = unreported.some((agent) => {
    return !isAgentQuiet(agent, site, now)
  })
  return isAlive ? 'run' : 'quiet'
}

/**
 * A piece's mark as it is now; a ring while the facts are not there yet.
 *
 * @param now - Milliseconds since the epoch.
 */
export function pieceMarkNow(
  piece: SitePiece,
  facts: SiteFacts | undefined,
  now: number
): { readonly mark: Mark; readonly toneClass: string } {
  return pieceMark(facts ? pieceAgentState(piece, facts, now) : 'idle')
}

/** A piece's mark in the top bar and the Pieces tab: a dot while an agent is at work or quiet, else a ring. */
function pieceMark(state: PieceAgentState): { readonly mark: Mark; readonly toneClass: string } {
  return { mark: state === 'idle' ? 'ring' : 'dot', toneClass: `c-${state}` }
}

/** Tasks done of all; none when the piece has no plan. */
export function taskProgress(piece: SitePiece): TaskProgress | undefined {
  return piece.tasks.length === 0
    ? undefined
    : {
        done: piece.tasks.filter((task) => {
          return task.state === 'done'
        }).length,
        all: piece.tasks.length,
      }
}

/** The share of a piece's tasks done, as the width of its bar. */
export function progressWidth(progress: TaskProgress | undefined): string {
  return progress ? `${Math.round((progress.done / progress.all) * 100)}%` : '0%'
}

/**
 * What a piece's pill says, and how it is drawn: running, quiet, all done, open; a closed piece says how it closed.
 *
 * @param progress - Its tasks done of all (`taskProgress`); none when it has no plan.
 */
export function pieceLook(
  piece: SitePiece,
  state: PieceAgentState,
  progress: TaskProgress | undefined
): { readonly pill: string; readonly tone: Tone; readonly mark: Mark } {
  if (piece.closed) {
    return { pill: piece.closed.outcome === 'done' ? 'done' : 'given up', tone: 'done', mark: 'dot' }
  }
  if (state !== 'idle') {
    return state === 'run'
      ? { pill: 'running', tone: 'run', mark: 'dot' }
      : { pill: 'quiet', tone: 'quiet', mark: 'dot' }
  }
  return progress && progress.done === progress.all
    ? { pill: 'all done', tone: 'done', mark: 'dot' }
    : { pill: 'open', tone: 'idle', mark: 'ring' }
}

/** A piece's stage in the words of its row: `task 2 of 3`, `review`, `your review`, `tests`, `ready to close`; none once closed. */
export function stageWords(piece: SitePiece): string {
  const { stage } = piece
  switch (stage.kind) {
    case 'no-definition': {
      return piece.plan ? 'no definition' : 'no plan yet'
    }
    case 'plan-approval': {
      return 'your yes to the plan'
    }
    case 'task': {
      return `task ${stage.task.n} of ${piece.definition?.tasks.length ?? stage.task.n}`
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

/** The reviews a piece's definition has, in words; none when it has no definition. */
export function reviewWords(piece: SitePiece): string {
  const { definition } = piece
  if (!definition) {
    return ''
  }
  const reviews = [definition.claudeReview ? 'Claude review' : '', definition.ownerReview ? 'your review' : '']
  return reviews.filter(Boolean).join(' and ') || 'none'
}

/** What a piece with no definition is to do: fill in the head of its plan. */
export const NO_DEFINITION_WORDS =
  'Fill in the head of its plan: a "### Task N: <title> (<model>)" line for each task, and "- Claude review: yes" or "- Owner review: yes" for a review it has.'

/** A task's model, and its split reason from the second task on, as the plan's head says them. */
export function taskModelWords(task: SiteTask): string {
  if (!task.model) {
    return ''
  }
  return task.split ? `${task.model}, split: ${task.split}` : task.model
}
