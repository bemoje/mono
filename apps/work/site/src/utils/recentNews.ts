/** What came in last, as the top bar and the Inbox say it: the question last answered, the agent that last reported. */
import type { SiteAgent } from '../../../src/server/siteFacts'
import type { SiteEventOf } from '../../../src/server/siteFacts'
import type { SiteFacts } from '../../../src/server/siteFacts'
import { shortWorkName } from './workNames'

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

/** The agent that reported last, with the short name of its work, `w-14`, or none. */
export function lastReported(facts: SiteFacts): { readonly agent: SiteAgent; readonly work: string } | undefined {
  const all = [
    ...facts.works.flatMap((work) => {
      return work.agents.map((agent) => {
        return { agent, work: shortWorkName(work.handle) }
      })
    }),
    ...facts.agentsWithNoWork.map((agent) => {
      return { agent, work: '' }
    }),
  ].filter(({ agent }) => {
    return agent.reportedAt !== undefined
  })
  return all.sort((a, b) => {
    return (b.agent.reportedAt ?? '').localeCompare(a.agent.reportedAt ?? '')
  })[0]
}
