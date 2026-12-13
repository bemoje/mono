/** What a piece's mark in the top bar and its row say: an agent at work, quiet, or none. */
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SitePiece } from '../../../src/server/siteFacts'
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

/** A piece's mark in the top bar and the Pieces tab: a dot while an agent is at work or quiet, else a ring. */
export function pieceMark(state: PieceAgentState): { readonly mark: Mark; readonly toneClass: string } {
  return { mark: state === 'idle' ? 'ring' : 'dot', toneClass: `c-${state}` }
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
