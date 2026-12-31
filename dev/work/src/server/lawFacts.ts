import type { SiteLaws } from './siteTypes'
import { isOfKind } from './siteParts'
import { openMatters } from '../events/openMatters'
import { readLawBook } from '../laws/lawBookFile'
import { shownWeek } from '../works/shownWeek'

/** What the page of the laws shows: the book, what is open about each law, and the proposals. */
export function lawFacts(mainCheckout: string, now: number): SiteLaws {
  const book = readLawBook(mainCheckout)
  const { events } = shownWeek(mainCheckout, now)
  const open = openMatters(events, book.laws)
  const openIds = new Set(
    open.map((event) => {
      return event.id
    })
  )
  const ofLaws = open.filter(isOfKind('law-doubted', 'law-broken', 'law-proposal'))
  return {
    madeAt: new Date(now).toISOString(),
    laws: book.laws.map((law) => {
      return {
        ...law,
        open: ofLaws.filter((event) => {
          return event.law === law.number
        }),
      }
    }),
    situations: book.whens,
    proposals: events.filter(isOfKind('law-proposal')).map((event) => {
      return { ...event, isOpen: openIds.has(event.id) }
    }),
  }
}
