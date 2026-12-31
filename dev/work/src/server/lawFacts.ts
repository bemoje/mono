import type { Law } from '../laws/lawBook'
import type { LawBook } from '../laws/lawBook'
import type { SiteLaws } from './siteTypes'
import type { WrittenEvent } from '../events/writtenEvent'
import { isOfKind } from './siteParts'
import { openMatters } from '../events/openMatters'
import { readLawBook } from '../laws/lawBookFile'
import { referenceTargetsOf } from './referenceTargets'
import { rowHtml } from './markdownHtml'
import { shownWeek } from '../works/shownWeek'

const isOfLaw = isOfKind('law-doubted', 'law-broken', 'law-proposal')

/** What the page of the laws shows: the book, what is open about each law, and the proposals. */
export function lawFacts(mainCheckout: string, now: number): SiteLaws {
  const book = readLawBook(mainCheckout)
  const { events, works, tasks } = shownWeek(mainCheckout, now)
  const open = openMatters(events, book.laws)
  const openIds = new Set(
    open.map((event) => {
      return event.id
    })
  )
  const ofLaws = open.filter(isOfLaw)
  const targets = referenceTargetsOf({ events, items: [...works, ...tasks], laws: book.laws })
  return {
    madeAt: new Date(now).toISOString(),
    html: Object.fromEntries(
      [...textsOfBook(book), ...events.flatMap(lawTextsOfEvent)].map((text) => {
        return [text, rowHtml(text, targets)]
      })
    ),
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

function textsOfBook({ laws, whens }: LawBook): string[] {
  const situations = Object.values(whens).map(({ what }) => {
    return what
  })
  return [...laws.flatMap(textsOfLaw), ...situations]
}

function textsOfLaw({ law, when, unless, consequence, repealed }: Law): string[] {
  const reasons = [...when, ...unless].flatMap(({ reason }) => {
    return reason ? [reason] : []
  })
  const checks = when.map(({ check }) => {
    return check
  })
  return [law, consequence, ...reasons, ...checks, ...(repealed ? [repealed.why] : [])]
}

function lawTextsOfEvent(event: WrittenEvent): string[] {
  if (!isOfLaw(event)) {
    return []
  }
  if (event.type === 'law-doubted') {
    return [event.missing]
  }
  return event.type === 'law-broken' ? [event.what, event.done] : [event.text]
}
