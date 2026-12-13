import type { WorkEvent } from '../events/workEvent'
import { questionAsReworded } from '../events/questions'
import { questionNumber } from '../events/questions'
import { takeOwnerEventsUntold } from '../database/toldTable'

const SHORT = 80
const MOST_LINES = 20

function short(text: string): string {
  const line = text.replaceAll(/\s+/g, ' ').trim()
  return line.length > SHORT ? `${line.slice(0, SHORT - 3)}...` : line
}

/** What a thing to settle is, in short. */
function thingOf(event: WorkEvent, events: readonly WorkEvent[]): string {
  switch (event.type) {
    case 'awaiting-owner': {
      return short(questionAsReworded(events, event).question)
    }
    case 'law-proposal': {
      return short(event.text)
    }
    case 'deferred': {
      return short(event.what)
    }
    case 'blocked': {
      return short(event.on)
    }
    case 'found': {
      return short(event.what)
    }
    case 'law-doubted': {
      return `law ${event.law} doubted: ${short(event.missing)}`
    }
    case 'law-broken': {
      return `law ${event.law} broken: ${short(event.what)}`
    }
    default: {
      return event.type
    }
  }
}

function recordedText(event: WorkEvent): string {
  switch (event.type) {
    case 'decision': {
      return `${short(event.what)} (${short(event.why)})`
    }
    case 'note': {
      return short(event.text)
    }
    case 'deferred': {
      return `${short(event.what)} (until ${short(event.until)})`
    }
    case 'blocked': {
      return short(event.on)
    }
    case 'found': {
      return `${short(event.what)} (${short(event.where)})`
    }
    case 'order-set': {
      return short(event.list.join(', '))
    }
    default: {
      return ''
    }
  }
}

function lineOf(event: WorkEvent, events: readonly WorkEvent[]): string {
  switch (event.type) {
    case 'settled': {
      const asked = events.find((one) => {
        return one.id === event.event
      })
      const number = asked ? questionNumber(asked) : undefined
      if (event.how === 'answered' && asked && number !== undefined) {
        return `Q${number} (${thingOf(asked, events)}): ${short(event.answer ?? '')}`
      }
      return `${asked ? thingOf(asked, events) : event.event}: settled as ${event.how}`
    }
    case 'work-opened': {
      return `Piece opened: ${event.work ?? ''}: ${short(event.title)}`
    }
    case 'work-closed': {
      return `Piece closed: ${event.work ?? ''} (${event.outcome})`
    }
    default: {
      return `Recorded ${event.type}: ${recordedText(event)}`.trimEnd()
    }
  }
}

/**
 * What the owner did on the site that this session has not been told: one line each, with the words to put in front,
 * or nothing. Told once: the session is marked as told (`takeOwnerEventsUntold`).
 */
export function ownerOnSite(main: string, session: string, readAll: () => WorkEvent[]): string {
  const done = takeOwnerEventsUntold(main, session)
  if (done.length === 0) {
    return ''
  }
  const events = readAll()
  const lines = done.slice(0, MOST_LINES).map((event) => {
    return `- ${lineOf(event, events)}`
  })
  const more = done.length - lines.length
  return [
    'The owner did this on the site since you were last told (already recorded):',
    ...lines,
    ...(more > 0 ? [`(and ${more} more: see .work/status.md)`] : []),
  ].join('\n')
}
