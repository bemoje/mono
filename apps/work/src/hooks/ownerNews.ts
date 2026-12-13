import type { WorkEvent } from '../events/workEvent'
import { questionAsReworded } from '../events/questions'
import { questionNumber } from '../events/questions'
import { takeOwnerEventsUntold } from '../database/toldTable'

const SHORT_TEXT_LENGTH = 80
const MOST_LINES = 20

function shortened(text: string): string {
  const line = text.replaceAll(/\s+/g, ' ').trim()
  return line.length > SHORT_TEXT_LENGTH ? `${line.slice(0, SHORT_TEXT_LENGTH - 3)}...` : line
}

/** What a thing to settle is, in short. */
function matterSummary(event: WorkEvent, events: readonly WorkEvent[]): string {
  switch (event.type) {
    case 'awaiting-owner': {
      return shortened(questionAsReworded(events, event).question)
    }
    case 'law-proposal': {
      return shortened(event.text)
    }
    case 'deferred': {
      return shortened(event.what)
    }
    case 'blocked': {
      return shortened(event.on)
    }
    case 'found': {
      return shortened(event.what)
    }
    case 'law-doubted': {
      return `law ${event.law} doubted: ${shortened(event.missing)}`
    }
    case 'law-broken': {
      return `law ${event.law} broken: ${shortened(event.what)}`
    }
    default: {
      return event.type
    }
  }
}

function recordedSummary(event: WorkEvent): string {
  switch (event.type) {
    case 'decision': {
      return `${shortened(event.what)} (${shortened(event.why)})`
    }
    case 'note': {
      return shortened(event.text)
    }
    case 'deferred': {
      return `${shortened(event.what)} (until ${shortened(event.until)})`
    }
    case 'blocked': {
      return shortened(event.on)
    }
    case 'found': {
      return `${shortened(event.what)} (${shortened(event.where)})`
    }
    case 'order-set': {
      return shortened(event.list.join(', '))
    }
    default: {
      return ''
    }
  }
}

function ownerDoingLine(event: WorkEvent, events: readonly WorkEvent[]): string {
  switch (event.type) {
    case 'settled': {
      const asked = events.find((one) => {
        return one.id === event.event
      })
      const number = asked ? questionNumber(asked) : undefined
      if (event.how === 'answered' && asked && number !== undefined) {
        return `Q${number} (${matterSummary(asked, events)}): ${shortened(event.answer ?? '')}`
      }
      return `${asked ? matterSummary(asked, events) : event.event}: settled as ${event.how}`
    }
    case 'work-opened': {
      return `Piece opened: ${event.work ?? ''}: ${shortened(event.title)}`
    }
    case 'work-closed': {
      return `Piece closed: ${event.work ?? ''} (${event.outcome})`
    }
    default: {
      return `Recorded ${event.type}: ${recordedSummary(event)}`.trimEnd()
    }
  }
}

/**
 * What the owner did on the site that this session has not been told: one line each, with the words to put in front,
 * or nothing. Told once: the session is marked as told (`takeOwnerEventsUntold`).
 *
 * @param session - The session's ID.
 * @param readAll - Gives every event, to name what the owner's events refer to; called only when there is news.
 */
export function takeOwnerNews(mainCheckout: string, session: string, readAll: () => WorkEvent[]): string {
  const done = takeOwnerEventsUntold(mainCheckout, session)
  if (done.length === 0) {
    return ''
  }
  const events = readAll()
  const lines = done.slice(0, MOST_LINES).map((event) => {
    return `- ${ownerDoingLine(event, events)}`
  })
  const more = done.length - lines.length
  return [
    'The owner did this on the site since you were last told (already recorded):',
    ...lines,
    ...(more > 0 ? [`(and ${more} more: see .work/status.md)`] : []),
  ].join('\n')
}
