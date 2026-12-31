import type { WrittenEvent } from '../events/writtenEvent'
import { questionTextOf } from '../events/questions'
import { questionName } from '../events/questions'
import { readEvents } from '../database/eventsTable'
import { shortenedText } from '../shortenedText'
import { takeOwnerEventsUntold } from '../database/toldTable'
import { STATUS_FILE } from '../stateDirectory'

// The longest a text of an event is in a line of news
const SUMMARY_MAX_LENGTH = 80
// The most lines of news a session is told at once
const MAX_NEWS_LINES = 20

/**
 * What the owner did on the site that this session has not been told: one line each, with the words to put in front,
 * or nothing. Told once: the session is marked as told. Every event is read only when there is news, to name what the
 * owner's events refer to.
 */
export function takeOwnerNews(mainCheckout: string, sessionId: string): string {
  const untold = takeOwnerEventsUntold(mainCheckout, sessionId)
  if (untold.length === 0) {
    return ''
  }
  const events = readEvents(mainCheckout)
  const lines = untold.slice(0, MAX_NEWS_LINES).map((event) => {
    return `- ${ownerDoingLine(event, events)}`
  })
  const more = untold.length - lines.length
  return [
    'The owner did this on the site since you were last told (already recorded):',
    ...lines,
    ...(more > 0 ? [`(and ${more} more: see ${STATUS_FILE})`] : []),
  ].join('\n')
}

function ownerDoingLine(event: WrittenEvent, events: readonly WrittenEvent[]): string {
  switch (event.type) {
    case 'settled': {
      const asked = events.find((one) => {
        return one.id === event.event
      })
      const name = asked ? questionName(asked) : undefined
      if (event.how === 'answered' && asked && name !== undefined) {
        return `${name} (${matterSummary(asked, events)}): ${shortened(event.answer ?? '')}`
      }
      return `${asked ? matterSummary(asked, events) : event.event}: settled as ${event.how}`
    }
    case 'work-opened': {
      return `Work opened: ${event.work ?? ''}: ${shortened(event.title)}`
    }
    case 'work-closed': {
      return `Work closed: ${event.work ?? ''} (${event.outcome})`
    }
    case 'start-asked': {
      if (event.event !== undefined) {
        return startAsWorkLine(event.event, events)
      }
      const handle = itemOf(event)
      return `Start ${handle}: run yarn work start ${handle} now, and begin it`
    }
    case 'held': {
      const handle = itemOf(event)
      return `Hold ${handle} until ${shortened(event.until)}: it is held now, so start nothing more of it before yarn work start ${handle}`
    }
    default: {
      return `Recorded ${event.type}: ${recordedSummary(event)}`.trimEnd()
    }
  }
}

function matterSummary(event: WrittenEvent, events: readonly WrittenEvent[]): string {
  switch (event.type) {
    case 'awaiting-owner':
    case 'law-proposal': {
      return shortened(questionTextOf(events, event))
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

function shortened(text: string): string {
  return shortenedText(text.replaceAll(/\s+/g, ' ').trim(), SUMMARY_MAX_LENGTH)
}

// What the owner asked to have started, which was left open
function startAsWorkLine(id: string, events: readonly WrittenEvent[]): string {
  const left = events.find((one) => {
    return one.id === id
  })
  const what = left ? matterSummary(left, events) : id
  return `Start as a work: ${what}: open it with yarn work open --from ${id}, with its --spec, or --title, --text and --model`
}

// The handle of the work, the task or the queued item an event is of
function itemOf(event: WrittenEvent): string {
  return event.work ?? event.task ?? ('queued' in event ? event.queued : undefined) ?? ''
}

function recordedSummary(event: WrittenEvent): string {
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
    default: {
      return ''
    }
  }
}
