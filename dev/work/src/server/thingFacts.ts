import type { Law } from '../laws/lawBook'
import type { ShownWeek } from '../works/shownWeek'
import type { SiteThings } from './siteTypes'
import type { WrittenEvent } from '../events/writtenEvent'
import { findQuestion } from '../events/questions'
import { holdOf } from '../works/holds'
import { isLeftOpen } from './siteParts'
import { isOfKind } from './siteParts'
import { isQuestion } from '../events/questions'
import { openMatters } from '../events/openMatters'
import { plainText } from './markdownHtml'
import { plainTitle } from './markdownHtml'
import { questionName } from '../events/questions'
import { questionNumber } from '../events/questions'
import { questionTextOf } from '../events/questions'
import { readLawBook } from '../laws/lawBookFile'
import { referenceTargetsOf } from './referenceTargets'
import { shortNameOf } from '../works/workNames'
import { shownWeek } from '../works/shownWeek'

type Thing = SiteThings['things'][number]

/** What Search ranks: this week's works, tasks, questions, laws and what was said or left open, each with its page. */
export function thingFacts(mainCheckout: string, now: number): SiteThings {
  const { laws } = readLawBook(mainCheckout)
  const week = shownWeek(mainCheckout, now)
  const open = openMatters(week.events, laws)
  return {
    things: [
      ...itemThings(week),
      ...questionThings(week, laws),
      ...lawThings(laws, open),
      ...eventThings(week.events, open),
    ],
  }
}

function itemThings({ events, works, tasks }: ShownWeek): Thing[] {
  return [...works.toReversed(), ...tasks.toReversed()].map((item) => {
    const name = shortNameOf(item.handle)
    const outcome = item.closed?.outcome === 'given-up' ? 'given up' : item.closed?.outcome
    return {
      kind: item.kind,
      name,
      text: plainTitle(item.title),
      note: outcome ?? (holdOf(events, item.handle) ? 'held' : 'open'),
      isOpen: !item.closed,
      work: name,
      address: name,
    }
  })
}

function questionThings({ events, works, tasks }: ShownWeek, laws: readonly Law[]): Thing[] {
  const targets = referenceTargetsOf({ events, items: [...works, ...tasks], laws })
  return events
    .filter(isQuestion)
    .toReversed()
    .flatMap((question): Thing[] => {
      const name = questionName(question)
      if (name === undefined) {
        return []
      }
      const settled = findQuestion(events, questionNumber(question) ?? 0)?.settled
      const owner = question.work ?? question.task
      return [
        {
          kind: 'question',
          name,
          text: plainText(questionTextOf(events, question)),
          note: settled ? settled.how : 'waiting',
          isOpen: !settled,
          ...(owner ? { work: shortNameOf(owner) } : {}),
          // Of a settled one of no work, only a proposal is shown anywhere
          address: targets.get(name) ?? (question.type === 'law-proposal' ? 'laws' : ''),
        },
      ]
    })
}

function lawThings(laws: readonly Law[], open: readonly WrittenEvent[]): Thing[] {
  return laws.toReversed().map((law) => {
    const name = `LAW-${law.number}`
    const isInDoubt = open.some((event) => {
      return event.type === 'law-doubted' && event.law === law.number
    })
    const standing = isInDoubt ? 'in doubt' : law.severity.toLowerCase()
    return {
      kind: 'law',
      name,
      text: plainText(law.law),
      note: law.repealed ? 'repealed' : standing,
      isOpen: !law.repealed,
      address: `laws/${name}`,
    }
  })
}

function eventThings(events: readonly WrittenEvent[], open: readonly WrittenEvent[]): Thing[] {
  const said = events.filter(isOfKind('note', 'decision', 'deferred', 'blocked', 'found'))
  return said.toReversed().map((event) => {
    const owner = event.work ?? event.task
    const isOpen = isLeftOpen(event) && open.includes(event)
    const settled = isOpen ? 'open' : 'settled'
    const text = event.type === 'note' ? event.text : event.type === 'blocked' ? event.on : event.what
    return {
      kind: 'event',
      name: event.type,
      text: plainText(text),
      note: isLeftOpen(event) ? settled : 'recorded',
      isOpen,
      ...(owner ? { work: shortNameOf(owner) } : {}),
      address: owner ? shortNameOf(owner) : '',
    }
  })
}
