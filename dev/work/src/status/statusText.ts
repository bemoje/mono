import type { AgentState } from '../agents/agentStatus'
import type { AgentStatus } from '../agents/agentStatus'
import type { ShownStep } from '../agents/agentSteps'
import type { TaskStatus } from './gatherStatus'
import type { WorkStatus } from './gatherStatus'
import type { StatusFacts } from './gatherStatus'
import type { Hold } from '../works/holds'
import type { QueuedItem } from '../queue/queuedItems'
import type { StatusEntry } from './statusGroups'
import type { StatusGroup } from './statusGroups'
import type { WrittenEvent } from '../events/writtenEvent'
import { agentStateAt } from '../agents/agentStatus'
import { countOf } from '../countOf'
import { dayOf } from '../events/dayOf'
import { isHoldDue } from '../works/holds'
import { minutesToMs } from '@bemoje/date/minutesToMs'
import { openMatters } from '../events/openMatters'
import { owedNext } from '../works/workStage'
import { questionAsReworded } from '../events/questions'
import { questionName } from '../events/questions'
import { shortenedText } from '../shortenedText'
import { statusEntries } from './statusGroups'

// The longest a line may be (a law's line is never cut)
const MAX_LINE_LENGTH = 200
// A question that only waits for a yes or no (it has a pick and holds nothing
// up) is one short line
const SHORT_LINE_LENGTH = 110
// The most items one list is ever given, whatever the room
const MAX_ITEMS_PER_LIST = 40
// The whole text never passes this, so the hook at a session's start prints it
// whole
const MAX_STATUS_CHARACTERS = 7500
// The laws section is taken first and whole, up to this many characters of
// lines; past it a line says how many more the site has
const LAWS_ROOM = 2000
// Room kept for the notice of a text cut at its end
const CUT_NOTICE_RESERVE = 150
// How far before the most the whole may be a text too long is cut, for its
// notice
const CUT_NOTICE_MARGIN = 120
const SITE = 'the site: yarn work serve'
const AGENT_STATE_WORDS: Readonly<Record<AgentState, string>> = {
  running: 'running',
  reported: 'reported',
  ended: 'ended without a report',
}

const START_ASKED = 'the owner asked to start it'
// The groups of what is open, in order; a session reads it, so "you" is not the
// owner
const OPEN_GROUPS: readonly { readonly group: StatusGroup; readonly heading: string }[] = [
  { group: 'backlog', heading: '## Backlog' },
  { group: 'in-progress', heading: '## In progress' },
  { group: 'paused', heading: '## Paused' },
  { group: 'waiting', heading: '## Works and tasks waiting on the owner' },
]

type Asked = Extract<WrittenEvent, { readonly type: 'awaiting-owner' }>

// One section: its heading, the items the budget cuts, lines always shown after
// them, and what it says of none
type Section = {
  readonly heading: string
  readonly items: readonly string[]
  readonly after: readonly string[]
  readonly none: string
  // Its items are given room before the others, uncut, up to a room of their
  // own: the laws
  readonly isTakenFirst?: true
}

/**
 * The status text of what was gathered, short enough to print at every session's
 * start. Its sections: the laws proposed, doubted or broken; what waits on the
 * owner; the works, the tasks and what is to become one, by where they stand (a
 * group with none is left out, and those closed in the last week are a count);
 * the agents that run, each with its step, when one does;
 * what is left open, oldest first: put off, blocked and found, each with the id
 * that `yarn work event settled --event` takes.
 *
 * The laws are first, so the own cut of the hook at a session's start can only
 * reach the sections after them, and they are taken first and whole. The rest of
 * the room is shared, so the text is cut inside sections and never loses one, and
 * a cut list says how many the site has: a section that needs less than an equal
 * share gives the rest to the others.
 */
export function statusText(facts: StatusFacts): string {
  return fitSectionsToRoom(`# Work status (made ${facts.madeAt}; ${SITE})`, statusSections(facts))
}

// The sections, in the order they are written, each with all its items
function statusSections(facts: StatusFacts): Section[] {
  const open = openMatters(facts.events, facts.laws)
  return [
    lawsSection(open),
    waitingSection(facts, open),
    ...groupSections(facts),
    ...runningSection(facts),
    leftOpenSection(open),
  ]
}

function lawsSection(open: readonly WrittenEvent[]): Section {
  return {
    heading: '## Laws proposed, doubted or broken',
    items: linesOf(open, lawLine),
    after: [],
    none: '(none)',
    isTakenFirst: true,
  }
}

// The lines `lineOf` gives of `events`, those it gives none of left out
function linesOf(events: readonly WrittenEvent[], lineOf: (event: WrittenEvent) => string | undefined): string[] {
  return events.flatMap((event) => {
    const line = lineOf(event)
    return line === undefined ? [] : [line]
  })
}

// The line of a law proposed, doubted or broken; none of another event
function lawLine(event: WrittenEvent): string | undefined {
  switch (event.type) {
    case 'law-proposal': {
      const ofLaw = event.law ? ` of LAW-${event.law}` : ''
      return `- ${questionName(event) ?? event.id}: ${event.change}${ofLaw}: ${event.text}`
    }
    case 'law-doubted': {
      return `- LAW-${event.law} in doubt: ${event.missing}`
    }
    case 'law-broken': {
      return `- LAW-${event.law} broken: ${event.what}; done: ${event.done}`
    }
    default: {
      return undefined
    }
  }
}

function waitingSection(facts: StatusFacts, open: readonly WrittenEvent[]): Section {
  const asked = open.flatMap((event) => {
    return event.type === 'awaiting-owner' ? [questionAsReworded(facts.events, event)] : []
  })
  const questionsInOrder = [
    ...asked.filter(holdsSomethingUp),
    ...asked.filter((event) => {
      return !holdsSomethingUp(event)
    }),
  ]
  return {
    heading: '## Waiting on the owner',
    items: questionsInOrder.map(questionLine),
    after: [],
    none: '(nothing)',
  }
}

// A question holds something up when it says what; "nothing ..." (as the real
// questions often begin) says it holds nothing up
function holdsSomethingUp(event: Asked): boolean {
  const { holdsUp } = event
  return holdsUp ? !/^nothing\b/i.test(holdsUp.trim()) : false
}

// A question's line. One that holds something up says so and keeps its options;
// one that only waits for a yes or no is short
function questionLine(event: Asked): string {
  const name = questionName(event) ?? event.id
  const options = event.options.length
    ? ` [${(event.says?.length === event.options.length ? event.says : event.options).join(' / ')}]`
    : ''
  if (holdsSomethingUp(event)) {
    return `- ${name}: ${event.question} (holds up: ${event.holdsUp})${event.pick ? ` (pick: ${event.pick})` : ''}${options}`
  }
  if (event.pick) {
    return shortenedText(`- ${name}: ${event.question} (pick: ${event.pick})`, SHORT_LINE_LENGTH)
  }
  return `- ${name}: ${event.question}${options}`
}

// The groups of works, tasks and what is to become one. In progress is always
// there, so a session sees that nothing is
function groupSections(facts: StatusFacts): Section[] {
  const entries = statusEntries(facts)
  const now = Date.parse(facts.madeAt)
  const openSections = OPEN_GROUPS.flatMap(({ group, heading }): Section[] => {
    const items = entries.flatMap((entry) => {
      return entry.group === group ? [entryLine(entry, now)] : []
    })
    return items.length > 0 || group === 'in-progress' ? [{ heading, items, after: [], none: '(nothing)' }] : []
  })
  return [...openSections, ...doneSection(entries)]
}

// The agents that are running, lookups too, each with the step it is at
function runningSection({ works, tasks, lookups }: StatusFacts): Section[] {
  const owned = [
    ...works.map(({ work, agents }) => {
      return { of: `of ${work.handle}`, agents }
    }),
    ...tasks.map(({ task, agents }) => {
      return { of: `of ${task.handle}`, agents }
    }),
    { of: '(lookup)', agents: lookups },
  ]
  const items = owned.flatMap(({ of, agents }) => {
    return agents.flatMap(({ role, id, step }) => {
      return step ? [`- ${role} (${id}) ${of}: ${stepText(step)}`] : []
    })
  })
  return items.length > 0 ? [{ heading: '## Running agents', items, after: [], none: '' }] : []
}

// The dot and the wait first: a line is cut at its end
function stepText({ what, ageMs, dot, wait }: ShownStep): string {
  const marks = [...(dot ? [`[${dot}]`] : []), `${Math.floor(ageMs / minutesToMs(1))} min`]
  return `${marks.join(' ')}${wait ? `, waits for ${wait}` : ''}: ${what}`
}

function doneSection(entries: readonly StatusEntry[]): Section[] {
  const countDone = (kind: StatusEntry['kind']) => {
    return entries.filter((entry) => {
      return entry.group === 'done' && entry.kind === kind
    }).length
  }
  const [works, tasks] = [countDone('work'), countDone('task')]
  const count = `- ${countOf(works, 'work')} and ${countOf(tasks, 'task')} closed in the last week, listed on ${SITE}`
  return works + tasks > 0 ? [{ heading: '## Done', items: [count], after: [], none: '' }] : []
}

function entryLine(
  entry: StatusEntry,
  // Milliseconds since 1970: when the facts were gathered
  now: number
): string {
  switch (entry.kind) {
    case 'work': {
      return workLine(entry.status, now)
    }
    case 'task': {
      return taskLine(entry.status, now)
    }
    case 'queued': {
      return queuedLine(entry.item)
    }
    case 'spec': {
      return `- ${entry.spec.path}: ${entry.spec.title} (a spec, its work not opened)`
    }
  }
}

function queuedLine(item: QueuedItem): string {
  const { handle, title, startedAt, queuedAt, startAskedAt } = item
  if (startedAt === undefined) {
    return `- ${handle}: ${title} (queued ${dayOf(queuedAt)}${startAskedAt ? `; ${START_ASKED}` : ''})`
  }
  return `- ${handle}: ${title} (started ${dayOf(startedAt)}). Next: yarn work start ${handle} --as <the work it became>, or yarn work drop ${handle}`
}

// Until what a work or a task waits, in place of what it owes next
function holdText(hold: Hold, now: number): string {
  const due = hold.starts === 'itself' ? 'due, and starts itself' : "due, on the owner's word"
  const notes = [...(isHoldDue(hold, now) ? [due] : []), ...(hold.startAskedAt ? [START_ASKED] : [])]
  return `On hold until ${hold.until}${notes.length > 0 ? ` (${notes.join('; ')})` : ''}`
}

// One open work in one line, with what it owes next
function workLine(
  status: WorkStatus,
  // Milliseconds since 1970: when the facts were gathered
  now: number
): string {
  const { work } = status
  const done = status.subtasks.filter((subtask) => {
    return subtask.state === 'done'
  }).length
  const facts = [
    ...agentsFact(status.agents, now),
    ...(status.subtasks.length > 0 ? [`subtasks ${done} of ${status.subtasks.length} done`] : []),
    ...(status.commits.length > 0 ? [`commits ${status.commits.length}`] : []),
    ...blockedFacts(status.blockedOn),
  ]
  const said = facts.length > 0 ? ` (${facts.join('; ')})` : ''
  const next = status.hold ? holdText(status.hold, now) : `Next: ${owedNext(status.stage, work.handle)}`
  return `- ${work.handle}: ${work.title}${said}. ${next}`
}

function blockedFacts(blockedOn: readonly string[]): string[] {
  return blockedOn.length > 0 ? [`blocked on ${blockedOn.join(', ')}`] : []
}

// The agents and the state of each, as one fact of a line; none when there are
// none
function agentsFact(agents: readonly AgentStatus[], now: number): string[] {
  const states = agents.map((agent) => {
    return `${agent.role} ${AGENT_STATE_WORDS[agentStateAt(agent, now)]}`
  })
  return states.length > 0 ? [`agents: ${states.join(', ')}`] : []
}

// One open task in one line, with whether it can close
function taskLine(
  status: TaskStatus,
  // Milliseconds since 1970: when the facts were gathered
  now: number
): string {
  const { task } = status
  const facts = [
    ...agentsFact(status.agents, now),
    ...(status.commits.length > 0 ? [`commits ${status.commits.length}`] : []),
    ...blockedFacts(status.blockedOn),
  ]
  const said = facts.length > 0 ? ` (${facts.join('; ')})` : ''
  return `- ${task.handle}: ${task.title}${said}. ${taskNextText(status, now)}`
}

function taskNextText({ task, hold, closeRefusal }: TaskStatus, now: number): string {
  if (hold) {
    return holdText(hold, now)
  }
  return closeRefusal ? `It cannot close yet: ${closeRefusal}` : `Next: yarn work close ${task.handle}`
}

function leftOpenSection(open: readonly WrittenEvent[]): Section {
  return { heading: '## Left open', items: linesOf(open, leftOpenLine), after: [], none: '(none)' }
}

// The line of a thing put off, blocked or found: its date, the id that settles
// it, and what it is; none of another event
function leftOpenLine(event: WrittenEvent): string | undefined {
  const head = `- ${dayOf(event.at)} ${event.id}`
  switch (event.type) {
    case 'deferred': {
      return `${head} put off${event.work ? ` (${event.work})` : ''}: ${event.what} (until ${event.until})`
    }
    case 'blocked': {
      return `${head} blocked${event.work ? ` (${event.work})` : ''}: on ${event.on}`
    }
    case 'found': {
      return `${head} found: ${event.where}: ${event.what}`
    }
    default: {
      return undefined
    }
  }
}

// The text of `title` and `sections`, each section's items cut to its share of
// the room
function fitSectionsToRoom(title: string, sections: readonly Section[]): string {
  // What no cut touches: the title, each heading with its fixed lines and blank
  // lines, and room for the cut notice
  const fixed =
    charactersOf([title, '']) +
    CUT_NOTICE_RESERVE +
    sections.reduce((sum, one) => {
      return sum + charactersOf([one.heading, '', ...one.after, ''])
    }, 0)
  let room = MAX_STATUS_CHARACTERS - fixed
  const shownFirst = new Map<Section, string[]>()
  for (const one of sections) {
    if (one.isTakenFirst) {
      const shown = linesThatFit(one.items, Math.min(LAWS_ROOM, Math.max(room, 0)), { cutLines: false })
      shownFirst.set(one, shown)
      room -= charactersOf(shown.length ? shown : [one.none])
    }
  }
  const share = sharesOfRoom(
    sections.filter((one) => {
      return !one.isTakenFirst
    }),
    room
  )
  const written = sections.flatMap((one) => {
    const items = shownFirst.get(one) ?? linesThatFit(one.items, share.get(one) ?? 0)
    const body = items.length ? items : [one.none]
    return [one.heading, '', ...body, ...one.after, '']
  })
  const text = [title, '', ...written, ''].join('\n')
  if (text.length <= MAX_STATUS_CHARACTERS) {
    return text
  }
  const cutAt = text.lastIndexOf('\n', MAX_STATUS_CHARACTERS - CUT_NOTICE_MARGIN)
  return `${text.slice(0, cutAt)}\n\n(cut here to stay short: the rest is on ${SITE})\n`
}

// The characters of lines as they are written, each line with its newline
function charactersOf(lines: readonly string[]): number {
  return lines.reduce((sum, line) => {
    return sum + line.length + 1
  }, 0)
}

// The items that fit in `room`, each cut to a line, at least the first two,
// then a line saying what was left out
function linesThatFit(
  items: readonly string[],
  room: number,
  how: { readonly cutLines?: boolean } = {}
): string[] {
  const { cutLines = true } = how
  const all = items.slice(0, MAX_ITEMS_PER_LIST).map((item) => {
    return cutLines ? shortenedText(item, MAX_LINE_LENGTH) : item
  })
  if (items.length <= MAX_ITEMS_PER_LIST && charactersOf(all) <= room) {
    return all
  }
  const shown: string[] = []
  let used = 0
  for (const item of all) {
    const reserve = moreLine(items.length - shown.length - 1).length + 1
    if (shown.length >= 2 && used + item.length + 1 + reserve > room) {
      break
    }
    shown.push(item)
    used += item.length + 1
  }
  const left = items.length - shown.length
  return left > 0 ? [...shown, moreLine(left)] : shown
}

function moreLine(n: number): string {
  return `- and ${n} more on ${SITE}`
}

// The room of each section: the smallest wants are met first, the larger share
// what is left equally
function sharesOfRoom(sections: readonly Section[], room: number): Map<Section, number> {
  const byWant = sections
    .map((section) => {
      const lines = section.items.slice(0, MAX_ITEMS_PER_LIST).map((item) => {
        return shortenedText(item, MAX_LINE_LENGTH)
      })
      return { section, want: charactersOf(lines) }
    })
    .sort((a, b) => {
      return a.want - b.want
    })
  const share = new Map<Section, number>()
  let left = Math.max(room, 0)
  byWant.forEach(({ section, want }, i) => {
    const give = Math.min(want, left / (byWant.length - i))
    share.set(section, give)
    left -= give
  })
  return share
}
