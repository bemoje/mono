import type { LawBook } from '../laws/lawBook'
import type { IsAlive } from '../gates/gateRuns'
import type { RunGit } from '../git/runGit'
import { SITE_EVENT_TYPES } from './shellFacts'
import { AlreadySettledError } from '../events/settlement'
import type { SiteSettlementRefusal } from './siteTypes'
import type { PullRequestDesk } from './pullRequestDesk'
import type { PageMemory } from './pageMemory'
import type { ReadGit } from '../git/readGit'
import { NO_MEMORY } from './pageMemory'
import { readGitBy } from '../git/readGit'
import { frontFacts } from './frontFacts'
import { gateLogOfRun } from './gateLogReading'
import { isLeftOpen } from './siteParts'
import { lawFacts } from './lawFacts'
import { shellFacts } from './shellFacts'
import { thingFacts } from './thingFacts'
import { workFacts } from './workFacts'
import { worksFrom } from '../works/workOrigins'
import type { NewEvent } from '../events/writtenEvent'
import type { WrittenEvent } from '../events/writtenEvent'
import type { RecordingContext } from '../commands/recordingContext'
import type { ReportDesk } from '../reports/reportDesk'
import { CLOSE_OUTCOMES } from '../events/writtenEvent'
import type { CloseOutcome } from '../events/writtenEvent'
import { agentTextsAndHtml } from './siteTexts'
import { gateLogAfter } from './gateLogReading'
import { isProcessAlive } from '../gates/processAlive'
import { holdWorkOrTask } from '../commands/holdCommands'
import { ownerField } from '../commands/holdCommands'
import { requireHeld } from '../commands/holdCommands'
import { waitingQueuedItems } from '../queue/queuedItems'
import { appendEvents } from '../database/eventsTable'
import { checkedLawDraft } from '../laws/lawBookFile'
import { closeWorkOrTask } from '../commands/closeCommands'
import { dayOf } from '../events/dayOf'
import { searchPapersAndChangedFiles } from './siteTexts'
import { isObject } from '@bemoje/is/isObject'
import { refreshStatus } from '../status/statusFile'
import { namedBy } from '../works/workOrTask'
import type { WorkOrTask } from '../works/workOrTask'
import { closeRefusalOf } from '../commands/closeCommands'
import { requireMayClose } from '../commands/closeCommands'
import { requireOneOpenTask } from '../tasks/tasks'
import { requireOneOpenWork } from '../works/works'
import { tasksOf } from '../tasks/tasks'
import { checkedEvent } from '../events/eventFields'
import { openMatters } from '../events/openMatters'
import { paperTextAndHtml } from './siteTexts'
import { worksOf } from '../works/works'
import { findQuestion } from '../events/questions'
import { questionNumberOfName } from '../events/questions'
import { readEvents } from '../database/eventsTable'
import { readLawBook } from '../laws/lawBookFile'
import { saveLawBook } from '../laws/saveLawBook'
import { settlementOf } from '../events/settlement'
import { siteFacts } from './siteFacts'
import { withChangedLaw } from '../laws/lawEdits'
import { withNewLaw } from '../laws/lawEdits'
import { withRepealedLaw } from '../laws/lawEdits'
import { withSituation } from '../laws/lawEdits'
import { RepealedLawError } from '../laws/lawEdits'
import type { Settlement } from '../events/settlement'
import { highestLawNumber } from '../laws/lawBook'
import { requireStandingLaw } from '../laws/lawEdits'
import { toError } from '@bemoje/fn/toError'
import { withoutMachinePaths } from '@bemoje/devkit/src/repo/files/withoutMachinePaths'

export type ApiRequest = {
  readonly method: string
  /** The path of the request, without its query: `/api/site`. */
  readonly path: string
  /** The query: a GET's fields. */
  readonly query: URLSearchParams
  /** The body of a POST, parsed from JSON. */
  readonly body: unknown
}

export type ApiAnswer = { readonly status: number; readonly body: unknown }

type ApiContext = {
  readonly mainCheckout: string
  readonly run: RunGit
  readonly now: number
  // Whether a gate's process is alive; by default it is looked at
  readonly isAlive?: IsAlive
  readonly reports?: ReportDesk
  readonly pullRequests?: Pick<PullRequestDesk, 'of'>
  readonly readGit: ReadGit
  readonly memory: PageMemory
}
type Fields = Readonly<Record<string, unknown>>
// A route is given a POST's body, or a GET's query, as its fields
type Route = (body: Fields, context: ApiContext) => unknown

const OK = 200
const BAD_REQUEST = 400
const NOT_FOUND = 404
const CONFLICT = 409

// The day of a time in milliseconds, as an ISO date (UTC)
function dayOfTime(now: number): string {
  return dayOf(new Date(now).toISOString())
}

// A field of a body that has to be a text. Throws when it is none
function requiredText(body: Fields, field: string): string {
  const value = body[field]
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error(`${field} is missing`)
  }
  return value
}

// A field of a body that has to be the number of a law. Throws when it is none
function requiredLawNumber(body: Fields): number {
  if (!Number.isInteger(body.number)) {
    throw new TypeError('number is not the number of a law')
  }
  return Number(body.number)
}

// The owner answers a question on the site: by its name (`'Q12'`), and the
// answer in their words
function answerQuestion(body: Fields, context: ApiContext): unknown {
  const [name, answer] = [requiredText(body, 'question'), requiredText(body, 'answer')]
  const asked = requireOpenQuestion(readEvents(context.mainCheckout), name)
  return appendEvents(
    context.mainCheckout,
    [{ type: 'settled', by: 'owner', event: asked.id, how: 'answered', answer }],
    {
      check: (held) => {
        requireOpenQuestion(held, name)
      },
    }
  )
}

// The question of that name, open. Throws when none has its number, or it is
// settled already
function requireOpenQuestion(events: readonly WrittenEvent[], name: string): WrittenEvent {
  const number = questionNumberOfName(name)
  const asked = number === undefined ? undefined : findQuestion(events, number)
  if (!asked) {
    throw new Error(`${name}: no question has that number`)
  }
  if (asked.settled) {
    throw new AlreadySettledError(`${name} was settled before`, settlementOf(asked.settled))
  }
  return asked.event
}

// The check of a thing the owner settles as done or dropped: a question is
// answered instead. It throws unless the thing it names is still open when it
// is written
function settlementCheck(fields: Fields, context: ApiContext): (held: readonly WrittenEvent[]) => void {
  if (fields.how !== 'done' && fields.how !== 'dropped') {
    throw new Error('settled: how is done or dropped; a question is answered')
  }
  const { laws } = readLawBook(context.mainCheckout)
  return (held) => {
    const isOpen = openMatters(held, laws).some((event) => {
      return event.id === fields.event
    })
    const settling = held.find((event) => {
      return event.type === 'settled' && event.event === fields.event
    })
    if (!isOpen && settling) {
      throw new AlreadySettledError(`settled: ${String(fields.event)} was settled before`, settlementOf(settling))
    }
    if (!isOpen) {
      throw new Error(`settled: ${String(fields.event)} is nothing open to settle`)
    }
  }
}

// The owner records an event on the site: its type and its fields, and the open
// work or the open task it belongs to by any name, never both
function recordOwnerEvent(body: Fields, context: ApiContext): unknown {
  // Who wrote it and a question's number are never the site's to say
  const { work, task, by: _by, q: _q, ...fields } = body
  const isSiteType = SITE_EVENT_TYPES.some((type) => {
    return type === fields.type
  })
  if (!isSiteType && fields.type !== 'settled') {
    throw new Error(`"${String(fields.type)}" is not recorded on the site (${SITE_EVENT_TYPES.join(', ')})`)
  }
  const check = fields.type === 'settled' ? settlementCheck(fields, context) : undefined
  const events = readEvents(context.mainCheckout)
  const workHandle =
    typeof work === 'string' && work ? requireOneOpenWork(worksOf(events), work).handle : undefined
  const taskHandle =
    typeof task === 'string' && task ? requireOneOpenTask(tasksOf(events), task).handle : undefined
  const event = checkedEvent({
    ...fields,
    by: 'owner',
    ...(workHandle ? { work: workHandle } : {}),
    ...(taskHandle ? { task: taskHandle } : {}),
  })
  return appendEvents(context.mainCheckout, [event], { ...(check ? { check } : {}) })
}

// The handle of the one of `items`, open or closed, that `word` names, so that
// a close of one closed is refused as settled; else of the one open it names.
// Throws when it names no open one, or several
function handleNamedBy<Item extends WorkOrTask>(
  items: readonly Item[],
  word: string,
  requireOneOpen: (items: readonly Item[], word: string) => Item
): string {
  const [only, ...others] = namedBy(items, word)
  return only && others.length === 0 ? only.handle : requireOneOpen(items, word).handle
}

// What a work's command records the owner's write with: it reads every event,
// so it is made only for that write
function ownerRecordingContext(context: ApiContext): RecordingContext {
  return { mainCheckout: context.mainCheckout, events: readEvents(context.mainCheckout), by: 'owner' }
}

// The outcome a body asks for. Throws when it is none a close may have
function requiredOutcome(body: Fields): CloseOutcome {
  const asked = requiredText(body, 'outcome')
  const outcome = CLOSE_OUTCOMES.find((one) => {
    return one === asked
  })
  if (!outcome) {
    throw new Error(`outcome is "${asked}", not ${CLOSE_OUTCOMES.join(' or ')}`)
  }
  return outcome
}

// Closes a work, done or given up: answered with the work where its directory
// is now. As done it is refused as the command is; as given up it closes anyway
function closeWorkForOwner(body: Fields, context: ApiContext): unknown {
  const outcome = requiredOutcome(body)
  const recording = ownerRecordingContext(context)
  const handle = handleNamedBy(worksOf(recording.events), requiredText(body, 'work'), requireOneOpenWork)
  if (outcome === 'done') {
    requireMayClose(recording, handle, context.run)
  }
  return closeWorkOrTask(recording, { name: handle, outcome })
}

// Closes a task, done or given up: answered with the task where its directory
// is now. As done it is refused as the command is, while an agent of it runs
// or its newest commit has no gate pass; as given up it closes anyway
function closeTaskForOwner(body: Fields, context: ApiContext): unknown {
  const outcome = requiredOutcome(body)
  const handle = handleNamedBy(
    tasksOf(readEvents(context.mainCheckout)),
    requiredText(body, 'task'),
    requireOneOpenTask
  )
  const recording = ownerRecordingContext(context)
  const refusal = outcome === 'done' ? closeRefusalOf(recording, handle, context.run) : undefined
  if (refusal) {
    throw new Error(`${refusal.handle} is not done: ${refusal.why}. Given up closes it all the same`)
  }
  return closeWorkOrTask(recording, { name: handle, outcome })
}

// The item a body names, by its whole handle: none is looked for by a part of
// its name. Throws when it is of no open work or task and no queued item
function requiredHandle(body: Fields, events: readonly WrittenEvent[]): string {
  const handle = requiredText(body, 'item')
  const isKnown = [...worksOf(events), ...tasksOf(events), ...waitingQueuedItems(events)].some((item) => {
    return item.handle === handle && !item.closed
  })
  if (!isKnown) {
    throw new Error(`${handle} is the handle of nothing that is open or queued`)
  }
  return handle
}

// Holds an open work or task for the owner: at once, so no sub agent starts on
// it before Claude hears of it
function holdForOwner(body: Fields, context: ApiContext): unknown {
  const recording = ownerRecordingContext(context)
  const handle = requiredHandle(body, recording.events)
  return holdWorkOrTask(recording, handle, { until: requiredText(body, 'until').trim(), starts: 'on-word' })
}

// The owner asks that what is held or queued be started, once: the site starts
// no session, so it waits until Claude, who hears of it, starts it
function askStartForOwner(body: Fields, context: ApiContext): unknown {
  const events = readEvents(context.mainCheckout)
  const item = requiredText(body, 'item')
  const isOfLeftOpen = events.filter(isLeftOpen).some((event) => {
    return event.id === item
  })
  const eventOf = isOfLeftOpen ? startAsWorkEvent : startAskedEvent
  const asked = isOfLeftOpen ? item : requiredHandle(body, events)
  const { laws } = readLawBook(context.mainCheckout)
  return appendEvents(context.mainCheckout, [eventOf(events, asked, laws)], {
    check: (held) => {
      eventOf(held, asked, laws)
    },
  })
}

// Throws for something left open that is settled, was asked for before, or has
// a work opened from it
function startAsWorkEvent(events: readonly WrittenEvent[], id: string, laws: LawBook['laws']): NewEvent {
  const isOpen = openMatters(events, laws).some((event) => {
    return event.id === id
  })
  if (!isOpen) {
    const settling = events.find((event) => {
      return event.type === 'settled' && event.event === id
    })
    if (settling) {
      throw new AlreadySettledError(`${id} was settled before`, settlementOf(settling))
    }
    throw new Error(`${id} is nothing open`)
  }
  const isAsked = events.some((event) => {
    return event.type === 'start-asked' && event.event === id
  })
  if (isAsked) {
    throw new Error(`you asked to start ${id} before: Claude hears of it with your next chat message`)
  }
  const [work] = worksFrom(events, new Set([id]))
  if (work) {
    throw new Error(`${work.handle} was opened from ${id} already`)
  }
  return { type: 'start-asked', by: 'owner', event: id }
}

// Throws for an item that is neither held nor queued, or was asked before
function startAskedEvent(events: readonly WrittenEvent[], handle: string): NewEvent {
  const queued = waitingQueuedItems(events).find((item) => {
    return item.handle === handle
  })
  const held = queued ? undefined : requireHeld(events, handle)
  if (queued?.startedAt !== undefined) {
    throw new Error(`${handle} is started already`)
  }
  if (queued?.startAskedAt ?? held?.hold.startAskedAt) {
    throw new Error(`you asked to start ${handle} before: Claude hears of it with your next chat message`)
  }
  const ofItem = held ? ownerField(held.item) : { queued: handle }
  return { type: 'start-asked', by: 'owner', ...ofItem }
}

/** What a write of the law book answers: the book as saved, and why its note was not recorded when it was not. */
export type SavedBook = { readonly book: LawBook; readonly eventFailed?: string }

// The site's writes of the law book, one after another: each changes the book
// the one before saved
let lawBookWriteQueue: Promise<unknown> = Promise.resolve()

// Saves the law book as the owner changed it, with the laws as text, then
// records a note of the owner's that says what changed (`said`), so the
// timeline and a running session learn of it. The book stays saved when the
// note fails
function queueLawBookChange(
  context: ApiContext,
  change: (book: LawBook) => LawBook,
  said: (book: LawBook) => string
): Promise<SavedBook> {
  const saving = lawBookWriteQueue.then(() => {
    return saveLawBookAndNote(context, change, said)
  })
  lawBookWriteQueue = saving.catch(() => {
    return
  })
  return saving
}

async function saveLawBookAndNote(
  context: ApiContext,
  change: (book: LawBook) => LawBook,
  said: (book: LawBook) => string
): Promise<SavedBook> {
  const book = changedBookOrRefused(context, change)
  await saveLawBook(context.mainCheckout, book)
  try {
    appendEvents(context.mainCheckout, [{ type: 'note', by: 'owner', text: said(book) }])
    return { book }
  } catch (error) {
    return { book, eventFailed: withoutMachinePaths(toError(error).message, context.mainCheckout) }
  }
}

// The book as `change` makes it of the one saved; a change of a repealed law is
// refused as settled already
function changedBookOrRefused(context: ApiContext, change: (book: LawBook) => LawBook): LawBook {
  try {
    return change(readLawBook(context.mainCheckout))
  } catch (error) {
    if (error instanceof RepealedLawError) {
      throw new AlreadySettledError(
        `LAW-${error.number} was repealed on ${error.repealed.on}`,
        repealOf(context, error)
      )
    }
    throw toError(error)
  }
}

// What settled a repealed law: the note the site recorded of its repeal, or the
// book's date
function repealOf(context: ApiContext, { number, repealed }: RepealedLawError): Settlement {
  const note = readEvents(context.mainCheckout).findLast((event) => {
    return event.type === 'note' && event.text === repealNoteText(number, repealed.why)
  })
  const { at, by } = note ?? { at: repealed.on, by: 'owner' as const }
  return { at, by, how: 'repealed', answer: repealed.why }
}

const repealNoteText = (number: number, why: string) => {
  return `LAW-${number} repealed: ${why}`
}

// The sentence of the law `number` of a book that has it
function sentenceOf(book: LawBook, number: number): string {
  // The book was saved with it
  return book.laws.find((one) => {
    return one.number === number
  })!.law
}

// The owner makes a law of a draft: its number is one more than the highest
function newLaw(body: Fields, context: ApiContext): Promise<SavedBook> {
  return queueLawBookChange(
    context,
    (book) => {
      return withNewLaw(book, checkedLawDraft(body.law, book.whens), dayOfTime(context.now))
    },
    (book) => {
      const number = highestLawNumber(book.laws)
      return `LAW-${number} made: ${sentenceOf(book, number)}`
    }
  )
}

// The owner says a standing law anew
function changeLaw(body: Fields, context: ApiContext): Promise<SavedBook> {
  const number = requiredLawNumber(body)
  return queueLawBookChange(
    context,
    (book) => {
      // A repealed law is refused before its draft is read
      requireStandingLaw(book, number)
      return withChangedLaw(book, number, checkedLawDraft(body.law, book.whens))
    },
    (book) => {
      return `LAW-${number} changed: ${sentenceOf(book, number)}`
    }
  )
}

// The owner repeals a standing law, and says why
function repealLaw(body: Fields, context: ApiContext): Promise<SavedBook> {
  const [number, why] = [requiredLawNumber(body), requiredText(body, 'why')]
  return queueLawBookChange(
    context,
    (book) => {
      return withRepealedLaw(book, number, { on: dayOfTime(context.now), why })
    },
    () => {
      return repealNoteText(number, why)
    }
  )
}

// The owner describes a situation a law may hold in, or describes it anew
function describeSituation(body: Fields, context: ApiContext): Promise<SavedBook> {
  const [name, what, seenBy] = [
    requiredText(body, 'name'),
    requiredText(body, 'what'),
    requiredText(body, 'seenBy'),
  ]
  return queueLawBookChange(
    context,
    (book) => {
      return withSituation(book, name, { what, seenBy })
    },
    () => {
      return `Situation ${name} described: ${what}`
    }
  )
}

// A write under this path is of no work: it writes no status
const REPORTS_PATH = '/api/reports/'

function reportDeskIn(context: ApiContext): ReportDesk {
  if (!context.reports) {
    throw new Error('this server makes no reports')
  }
  return context.reports
}

// The names a body asks to be made; none for every stored one
function namesToMake(body: Fields): string[] {
  const { names = [] } = body
  const isListOfNames =
    Array.isArray(names) &&
    names.every((name) => {
      return typeof name === 'string'
    })
  if (!isListOfNames) {
    throw new Error('names is not a list of report names')
  }
  return names
}

function lookAtReports(body: Fields, context: ApiContext): unknown {
  const desk = reportDeskIn(context)
  const shown = body.shown === undefined ? {} : { shown: requiredText(body, 'shown') }
  desk.look({ isOpened: body.opened === true, ...shown, now: context.now })
  return { reports: desk.list() }
}

function makeReports(body: Fields, context: ApiContext): unknown {
  const desk = reportDeskIn(context)
  desk.make(namesToMake(body))
  return { reports: desk.list() }
}

// How the pages are asked for
function pageHow(context: ApiContext) {
  const { run, readGit, memory, now, isAlive, pullRequests } = context
  const given = { ...(isAlive ? { isAlive } : {}), ...(pullRequests ? { pullRequests } : {}) }
  return { run, readGit, memory, now, ...given }
}

// The number of a run of a gate. Throws when the query gives none
function requiredRun(query: Fields): number {
  const run = Number(requiredText(query, 'run'))
  if (!Number.isSafeInteger(run)) {
    throw new TypeError('run is not the number of a run of a gate')
  }
  return run
}

const ROUTES: Readonly<Record<string, Route>> = {
  'GET /api/shell': (_query, context) => {
    return shellFacts(context.mainCheckout, context.now)
  },
  'GET /api/front': (_query, context) => {
    return frontFacts(context.mainCheckout, pageHow(context))
  },
  'GET /api/work': (query, context) => {
    return workFacts(context.mainCheckout, requiredText(query, 'name'), pageHow(context))
  },
  'GET /api/laws': (_query, context) => {
    return lawFacts(context.mainCheckout, context.now)
  },
  'GET /api/things': (_query, context) => {
    return thingFacts(context.mainCheckout, context.now)
  },
  'GET /api/gate': (query, context) => {
    const point = typeof query.point === 'string' ? query.point : undefined
    const at = { now: context.now, isAlive: context.isAlive ?? isProcessAlive }
    return gateLogOfRun(context.mainCheckout, requiredRun(query), point, at)
  },
  'GET /api/site': (_body, context) => {
    return siteFacts(context.mainCheckout, context)
  },
  'GET /api/paper': (query, context) => {
    return paperTextAndHtml(context.mainCheckout, requiredText(query, 'path'), context)
  },
  'GET /api/agent': (query, context) => {
    return agentTextsAndHtml(context.mainCheckout, requiredText(query, 'id'), context)
  },
  'GET /api/find': (query, context) => {
    return searchPapersAndChangedFiles(context.mainCheckout, requiredText(query, 'q'), pageHow(context))
  },
  'GET /api/gate-log': (query, context) => {
    const point = typeof query.point === 'string' ? query.point : undefined
    const at = { now: context.now, isAlive: context.isAlive ?? isProcessAlive }
    return gateLogAfter(context.mainCheckout, point, at)
  },
  'GET /api/reports': (_query, context) => {
    return { reports: reportDeskIn(context).list() }
  },
  'GET /api/report': (query, context) => {
    return reportDeskIn(context).stored(requiredText(query, 'name'))
  },
  'GET /api/reports/ask': (query, context) => {
    return reportDeskIn(context).ask(requiredText(query, 'name'), requiredText(query, 'input'))
  },
  'POST /api/reports/look': lookAtReports,
  'POST /api/reports/make': makeReports,
  'POST /api/answer': answerQuestion,
  'POST /api/events': recordOwnerEvent,
  'POST /api/hold': holdForOwner,
  'POST /api/start': askStartForOwner,
  'POST /api/work/close': closeWorkForOwner,
  'POST /api/task/close': closeTaskForOwner,
  'POST /api/laws/new': newLaw,
  'POST /api/laws/change': changeLaw,
  'POST /api/laws/repeal': repealLaw,
  'POST /api/laws/situation': describeSituation,
}

/**
 * Answers a request to the API. What the owner asked for that cannot be done (a
 * field missing, a law that is none) is a 400 with the reason, never a throw;
 * what is settled already, a 409 that says by what. After a write the status
 * file is written again, so a session that starts next prints what the owner
 * did. Every write is the owner's: an event the site records is written as the
 * owner's, and goes through the same check as any other.
 */
export async function answerApiRequest(
  request: ApiRequest,
  mainCheckout: string,
  how: {
    readonly run: RunGit
    readonly now?: number
    readonly isAlive?: IsAlive
    /** Without one, every route of the reports is refused. */
    readonly reports?: ReportDesk
    /** Without one, a page shows no pull request but a merged one. */
    readonly pullRequests?: Pick<PullRequestDesk, 'of'>
    /** How git is asked without waiting for it; by default the other is waited for. */
    readonly readGit?: ReadGit
    /** What the pages keep from one answer to the next; by default nothing. */
    readonly memory?: PageMemory
  }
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
      mainCheckout,
      run: how.run,
      now: how.now ?? Date.now(),
      ...(how.isAlive ? { isAlive: how.isAlive } : {}),
      ...(how.reports ? { reports: how.reports } : {}),
      ...(how.pullRequests ? { pullRequests: how.pullRequests } : {}),
      readGit: how.readGit ?? readGitBy(how.run),
      memory: how.memory ?? NO_MEMORY,
    })
    if (request.method === 'POST' && !request.path.startsWith(REPORTS_PATH)) {
      writeStatusAfterWrite(mainCheckout, how.run)
    }
    return { status: OK, body }
  } catch (error) {
    if (error instanceof AlreadySettledError) {
      const body: SiteSettlementRefusal = { error: error.message, settled: error.settled }
      return { status: CONFLICT, body }
    }
    return { status: BAD_REQUEST, body: { error: withoutMachinePaths(toError(error).message, mainCheckout) } }
  }
}

// Writes the status file after a write, which is made whatever comes of this:
// the answer says the write
function writeStatusAfterWrite(mainCheckout: string, run: RunGit): void {
  try {
    refreshStatus(mainCheckout, run)
  } catch {
    // Made again by the next write, command or hook
  }
}
