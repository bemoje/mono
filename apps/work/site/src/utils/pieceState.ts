/** What a piece's mark in the top bar and its row say: an agent at work, quiet, or none. */
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SitePiece } from '../../../src/server/siteFacts'

export type PieceState = 'run' | 'quiet' | 'idle'

/** At work while an agent that has not reported showed a sign of life within `quietMs`; quiet when it showed none. */
export function pieceState(piece: SitePiece, site: SiteFacts, now: number): PieceState {
  const unreported = piece.agents.filter((agent) => {
    return !agent.reported
  })
  if (unreported.length === 0) {
    return 'idle'
  }
  const isAlive = unreported.some((agent) => {
    const lastSign = Date.parse(site.live[agent.id]?.at ?? agent.joinedAt)
    return now - lastSign <= site.quietMs
  })
  return isAlive ? 'run' : 'quiet'
}
