/** What came in last, as the top bar and the Inbox say it: the question last answered, the agent that last reported. */
import type { SiteAgent } from '../../../src/server/siteFacts'
import type { SiteEventOf } from '../../../src/server/siteFacts'
import type { SiteFacts } from '../../../src/server/siteFacts'
import { shortPieceName } from './pieceNames'

/** The last question the owner answered: its number and when. */
export function lastAnswered(facts: SiteFacts): { readonly q: number; readonly at: string } | undefined {
  for (const event of facts.events.toReversed()) {
    if (event.type !== 'settled' || event.how !== 'answered') {
      continue
    }
    const asked = askedEventOf(event.event, facts)
    if (asked?.q !== undefined) {
      return { q: asked.q, at: event.at }
    }
  }
  return undefined
}

function askedEventOf(id: string, facts: SiteFacts): SiteEventOf<'awaiting-owner'> | undefined {
  const event = facts.events.find((one) => {
    return one.id === id
  })
  return event?.type === 'awaiting-owner' ? event : undefined
}

/** The agent that reported last, with the short name of its piece, `w-14`, or none. */
export function lastReported(facts: SiteFacts): { readonly agent: SiteAgent; readonly piece: string } | undefined {
  const all = [
    ...facts.pieces.flatMap((piece) => {
      return piece.agents.map((agent) => {
        return { agent, piece: shortPieceName(piece.handle) }
      })
    }),
    ...facts.agentsWithNoPiece.map((agent) => {
      return { agent, piece: '' }
    }),
  ].filter(({ agent }) => {
    return agent.reportedAt !== undefined
  })
  return all.sort((a, b) => {
    return (b.agent.reportedAt ?? '').localeCompare(a.agent.reportedAt ?? '')
  })[0]
}
