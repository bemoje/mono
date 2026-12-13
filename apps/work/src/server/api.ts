/**
 * What the site asks of the server: the status, the texts it names, and what the owner does on the site. Every write
 * is the owner's: an event the site records is written by `owner`, and goes through the same check as any other.
 */
import type { LawBook } from '../laws/Law'
import type { LawDraft } from '../laws/lawEdits'
import type { RunGit } from '../git/runGit'
import { SITE_EVENT_TYPES } from './siteData'
import { agentTexts } from './siteTexts'
import { appendEvents } from '../events/eventStore'
import { closeWork } from '../commands/pieceCommands'
import { findText } from './siteTexts'
import { isObject } from '@bemoje/is/isObject'
import { makeViews } from '../status/statusViews'
import { oneOpenPiece } from '../pieces/pieces'
import { openMatters } from '../events/workEvents'
import { openWork } from '../commands/pieceCommands'
import { paperText } from './siteTexts'
import { piecesOf } from '../pieces/pieces'
import { questionOf } from '../events/workEvents'
import { readEvents } from '../events/eventStore'
import { readLawBook } from '../laws/lawBookFile'
import { saveLawBook } from '../laws/saveLawBook'
import { siteData } from './siteData'
import { siteFacts } from './siteFacts'
import { withChangedLaw } from '../laws/lawEdits'
import { withNewLaw } from '../laws/lawEdits'
import { withRepealedLaw } from '../laws/lawEdits'
import { withSituation } from '../laws/lawEdits'

export type ApiRequest = {
  readonly method: string
  /** The path of the request, without its query: `/api/status`. */
  readonly path: string
  /** The query: a GET's fields. */
  readonly query: URLSearchParams
  /** The body of a POST, parsed from JSON. */
  readonly body: unknown
}

export type ApiAnswer = { readonly status: number; readonly body: unknown }

type ApiContext = { readonly main: string; readonly run: RunGit; readonly now: Date }
type Body = Readonly<Record<string, unknown>>
/** A route is given a POST's body, or a GET's query, as its fields. */
type Route = (body: Body, context: ApiContext) => unknown

const OK = 200
const BAD_REQUEST = 400
const NOT_FOUND = 404
const DATE_LENGTH = '2026-12-12'.length

/** A field of a body that has to be a text. Throws when it is none. */
function textOf(body: Body, field: string): string {
  const value = body[field]
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${field} is missing`)
  }
  return value
}

/** A field of a body that has to be the number of a law. Throws when it is none. */
function lawNumberOf(body: Body): number {
  if (!Number.isInteger(body.number)) {
    throw new TypeError('number is not the number of a law')
  }
  return Number(body.number)
}

/** The owner answers a question on the site: `Q12`, and the answer in their words. */
function answerQuestion(body: Body, context: ApiContext): unknown {
  const name = textOf(body, 'question')
  const asked = questionOf(readEvents(context.main), Number(name.replace(/^Q/i, '')))
  if (!asked) {
    throw new Error(`${name}: no question has that number`)
  }
  if (asked.settled) {
    throw new Error(`${name} was settled before`)
  }
  return appendEvents(context.main, [
    { type: 'settled', by: 'owner', event: asked.event.id, how: 'answered', answer: textOf(body, 'answer') },
  ])
}

/**
 * Throws unless a `settled` the owner records names a thing still open, as done or dropped: a question is answered
 * (`answerQuestion`).
 */
function checkSettling(fields: Body, context: ApiContext): void {
  if (fields.how !== 'done' && fields.how !== 'dropped') {
    throw new Error('settled: how is done or dropped; a question is answered')
  }
  const open = openMatters(readEvents(context.main), readLawBook(context.main).laws)
  if (
    !open.some((event) => {
      return event.id === fields.event
    })
  ) {
    throw new Error(`settled: ${String(fields.event)} is nothing open to settle`)
  }
}

/** The owner records an event on the site: its type and its fields, and the open piece it belongs to by any name. */
function recordEvent(body: Body, context: ApiContext): unknown {
  // Who wrote it and a question's number are never the site's to say
  const { work, by: _by, q: _q, ...fields } = body
  const isSiteType = SITE_EVENT_TYPES.some((type) => {
    return type === fields.type
  })
  if (!isSiteType && fields.type !== 'settled') {
    throw new Error(`"${String(fields.type)}" is not recorded on the site (${SITE_EVENT_TYPES.join(', ')})`)
  }
  if (fields.type === 'settled') {
    checkSettling(fields, context)
  }
  const handle =
    typeof work === 'string' && work ? oneOpenPiece(piecesOf(readEvents(context.main)), work).handle : undefined
  return appendEvents(context.main, [{ ...fields, by: 'owner', ...(handle ? { work: handle } : {}) } as never])
}

function ownersContext(context: ApiContext) {
  return { main: context.main, events: readEvents(context.main), by: 'owner' as const }
}

/** Opens a piece by its title: its papers are made in its folder. */
function openPiece(body: Body, context: ApiContext): unknown {
  return openWork(ownersContext(context), { title: textOf(body, 'title') })
}

function closePiece(body: Body, context: ApiContext): unknown {
  const outcome = textOf(body, 'outcome')
  if (outcome !== 'done' && outcome !== 'given-up') {
    throw new Error(`outcome is "${outcome}", not done or given-up`)
  }
  return closeWork(ownersContext(context), textOf(body, 'work'), outcome)
}

/** What the site gives back of a law change: the book saved, and why its event was not recorded when it was not. */
type SavedBook = { readonly book: LawBook; readonly eventFailed?: string }

/**
 * Saves the law book as the owner changed it, with the laws as text, then records a note of the owner's that says
 * what changed (`said`), so the timeline and a running session learn of it. The book stays saved when the note fails.
 */
async function savedBook(
  context: ApiContext,
  change: (book: LawBook) => LawBook,
  said: (book: LawBook) => string
): Promise<SavedBook> {
  const book = change(readLawBook(context.main))
  await saveLawBook(context.main, book)
  try {
    appendEvents(context.main, [{ type: 'note', by: 'owner', text: said(book) }])
    return { book }
  } catch (error) {
    return { book, eventFailed: error instanceof Error ? error.message : String(error) }
  }
}

/** The fields of a law the owner writes: its number, the day it was made and a repeal are never the site's to say. */
const DRAFT_FIELDS = ['law', 'when', 'unless', 'severity', 'consequence', 'enforced'] as const

function draftOf(body: Body): LawDraft {
  if (!isObject(body.law)) {
    throw new Error('law is missing')
  }
  const { law } = body
  // Checked as a law of the book when the book is: `checkedLawBook` names what is not as it has to be
  return Object.fromEntries(
    DRAFT_FIELDS.flatMap((field) => {
      return field in law ? [[field, law[field]]] : []
    })
  ) as LawDraft
}

/** The highest number of the book: a new law's. */
function newestNumber(book: LawBook): number {
  return Math.max(
    ...book.laws.map((law) => {
      return law.number
    })
  )
}

const ROUTES: Readonly<Record<string, Route>> = {
  'GET /api/status': (_body, context) => {
    return siteData(context.main, context)
  },
  'GET /api/site': (_body, context) => {
    return siteFacts(context.main, context)
  },
  'GET /api/paper': (query, context) => {
    return paperText(context.main, textOf(query, 'path'), context)
  },
  'GET /api/agent': (query, context) => {
    return agentTexts(context.main, textOf(query, 'id'), context.now)
  },
  'GET /api/find': (query, context) => {
    return findText(context.main, textOf(query, 'q'), context)
  },
  'POST /api/answer': answerQuestion,
  'POST /api/events': recordEvent,
  'POST /api/work/open': openPiece,
  'POST /api/work/close': closePiece,
  'POST /api/laws/new': (body, context) => {
    const draft = draftOf(body)
    return savedBook(
      context,
      (book) => {
        return withNewLaw(book, draft, context.now.toISOString().slice(0, DATE_LENGTH))
      },
      (book) => {
        return `LAW-${newestNumber(book)} made: ${draft.law}`
      }
    )
  },
  'POST /api/laws/change': (body, context) => {
    const [number, draft] = [lawNumberOf(body), draftOf(body)]
    return savedBook(
      context,
      (book) => {
        return withChangedLaw(book, number, draft)
      },
      () => {
        return `LAW-${number} changed: ${draft.law}`
      }
    )
  },
  'POST /api/laws/repeal': (body, context) => {
    const [number, why] = [lawNumberOf(body), textOf(body, 'why')]
    return savedBook(
      context,
      (book) => {
        return withRepealedLaw(book, number, { on: context.now.toISOString().slice(0, DATE_LENGTH), why })
      },
      () => {
        return `LAW-${number} repealed: ${why}`
      }
    )
  },
  'POST /api/laws/situation': (body, context) => {
    const [name, what, seenBy] = [textOf(body, 'name'), textOf(body, 'what'), textOf(body, 'seenBy')]
    return savedBook(
      context,
      (book) => {
        return withSituation(book, name, { what, seenBy })
      },
      () => {
        return `Situation ${name} described: ${what}`
      }
    )
  },
}

/**
 * Answers a request to the API. What the owner asked for that cannot be done (a field missing, a law that is none)
 * is a 400 with the reason, never a throw. After a write the text view is made again, so a session that starts next
 * prints what the owner did.
 */
export async function answerApi(
  request: ApiRequest,
  main: string,
  how: { readonly run: RunGit; readonly now?: Date }
): Promise<ApiAnswer> {
  const route = ROUTES[`${request.method} ${request.path}`]
  if (!route) {
    return {
      status: NOT_FOUND,
      body: { error: `${request.method} ${request.path} is nothing this server answers` },
    }
  }
  try {
    const fields = request.method === 'GET' ? Object.fromEntries(request.query) : request.body
    const body = await route(isObject(fields) ? fields : {}, {
      main,
      run: how.run,
      now: how.now ?? new Date(),
    })
    if (request.method === 'POST') {
      makeViews(main, { run: how.run, laws: readLawBook(main).laws })
    }
    return { status: OK, body }
  } catch (error) {
    return { status: BAD_REQUEST, body: { error: error instanceof Error ? error.message : String(error) } }
  }
}
