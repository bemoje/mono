/**
 * The status text, `.work/status.md`: short enough to print at every session's start. Its five sections: the laws
 * proposed, doubted or broken (first, taken whole); what waits on the owner; the works (the open ones, and a count of
 * those closed in the last week); the open tasks, and why one cannot close yet; what is left open, oldest first: put
 * off, blocked and found, each with the id that `yarn work event settled --event` takes. Each section has its share of
 * `MAX_STATUS_CHARACTERS`, so the text is cut inside sections and never loses one, and a cut list says how many the
 * site has.
 */
import type { AgentState } from '../agents/agentStatus'
import type { AgentStatus } from '../agents/agentStatus'
import type { TaskStatus } from './gatherStatus'
import type { WorkStatus } from './gatherStatus'
import type { StatusFacts } from './gatherStatus'
import type { WrittenEvent } from '../events/writtenEvent'
import { agentStateAt } from '../agents/agentStatus'
import { dayOf } from '../events/dayOf'
import { openMatters } from '../events/openMatters'
import { owedNext } from '../works/workStage'
import { questionAsReworded } from '../events/questions'
import { questionName } from '../events/questions'
import { shortenedText } from '../shortenedText'

/** The longest a line may be (a law's line is never cut). */
const MAX_LINE_LENGTH = 200
/** A question that only waits for a yes or no (it has a pick and holds nothing up) is one short line. */
const SHORT_LINE_LENGTH = 110
/** The most items one list is ever given, whatever the room. */
const MAX_ITEMS_PER_LIST = 40
/** The whole text never passes this, so the session-start hook prints it whole (../hooks/sessionStart.ts). */
const MAX_STATUS_CHARACTERS = 7500
/** The laws section is taken first and whole, up to this many characters of lines; past it a line says how many more the site has. */
const LAWS_ROOM = 2000
/** Room kept for the notice of a text cut at its end. */
const CUT_NOTICE_RESERVE = 150
/** How far before `MAX_STATUS_CHARACTERS` a text too long is cut, for its notice. */
const CUT_NOTICE_MARGIN = 120
const SITE = 'the site: yarn work serve'
const AGENT_STATE_WORDS: Readonly<Record<AgentState, string>> = {
  running: 'running',
  reported: 'reported',
  ended: 'ended without a report',
}

type Asked = Extract<WrittenEvent, { readonly type: 'awaiting-owner' }>

/** One section: its heading, the items the budget cuts, lines always shown after them, and what it says of none. */
type Section = {
  readonly heading: string
  readonly items: readonly string[]
  readonly after: readonly string[]
  readonly none: string
  /** Its items are given room before the others, uncut, up to `LAWS_ROOM`: the laws. */
  readonly isTakenFirst?: true
}

/**
 * The status text of what was gathered. The laws are first, so the session-start hook's own cut can only reach the
 * sections after them, and they are taken first and whole. The rest of `MAX_STATUS_CHARACTERS` is shared: a section
 * that needs less than an equal share gives the rest to the others.
 */
export function statusText(facts: StatusFacts): string {
  return fitSectionsToRoom(`# Work status (made ${facts.madeAt}; ${SITE})`, statusSections(facts))
}

/** The five sections, in the order they are written, each with all its items. */
function statusSections(facts: StatusFacts): Section[] {
  const open = openMatters(facts.events, facts.laws)
  return [
    lawsSection(open),
    waitingSection(facts, open),
    worksSection(facts),
    tasksSection(facts),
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

/** The lines `lineOf` gives of `events`, those it gives none of left out. */
function linesOf(events: readonly WrittenEvent[], lineOf: (event: WrittenEvent) => string | undefined): string[] {
  return events.flatMap((event) => {
    const line = lineOf(event)
    return line === undefined ? [] : [line]
  })
}

/** The line of a law proposed, doubted or broken; none of another event. */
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

/** A question holds something up when it says what; "nothing ..." (as the real questions often begin) says it holds nothing up. */
function holdsSomethingUp(event: Asked): boolean {
  const { holdsUp } = event
  return holdsUp ? !/^nothing\b/i.test(holdsUp.trim()) : false
}

/** A question's line. One that holds something up says so and keeps its options; one that only waits for a yes or no is short. */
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

function worksSection(facts: StatusFacts): Section {
  const openWorks = facts.works.filter((one) => {
    return !one.work.closed
  })
  const closedCount = facts.works.length - openWorks.length
  const now = Date.parse(facts.madeAt)
  return {
    heading: '## Works',
    items: [
      ...openWorks.map((status) => {
        return workLine(status, now)
      }),
      ...(closedCount ? [`- ${closedCount} closed in the last week, listed on ${SITE}`] : []),
    ],
    after: [],
    none: '(none open)',
  }
}

/**
 * One open work in one line, with what it owes next.
 *
 * @param now - Milliseconds since 1970: when the facts were gathered.
 */
function workLine(status: WorkStatus, now: number): string {
  const { work } = status
  const done = status.subtasks.filter((subtask) => {
    return subtask.state === 'done'
  }).length
  const facts = [
    ...agentsFact(status.agents, now),
    ...(status.subtasks.length > 0 ? [`subtasks ${done} of ${status.subtasks.length} done`] : []),
    ...(status.commits.length > 0 ? [`commits ${status.commits.length}`] : []),
  ]
  const said = facts.length > 0 ? ` (${facts.join('; ')})` : ''
  return `- ${work.handle}: ${work.title}${said}. Next: ${owedNext(status.stage, work.handle)}`
}

/** The agents and the state of each, as one fact of a line; none when there are none. */
function agentsFact(agents: readonly AgentStatus[], now: number): string[] {
  const states = agents.map((agent) => {
    return `${agent.role} ${AGENT_STATE_WORDS[agentStateAt(agent, now)]}`
  })
  return states.length > 0 ? [`agents: ${states.join(', ')}`] : []
}

function tasksSection(facts: StatusFacts): Section {
  const now = Date.parse(facts.madeAt)
  return {
    heading: '## Tasks',
    items: facts.tasks.flatMap((status) => {
      return status.task.closed ? [] : [taskLine(status, now)]
    }),
    after: [],
    none: '(none open)',
  }
}

/**
 * One open task in one line, with whether it can close.
 *
 * @param now - Milliseconds since 1970: when the facts were gathered.
 */
function taskLine(status: TaskStatus, now: number): string {
  const { task } = status
  const facts = [
    ...agentsFact(status.agents, now),
    ...(status.commits.length > 0 ? [`commits ${status.commits.length}`] : []),
  ]
  const said = facts.length > 0 ? ` (${facts.join('; ')})` : ''
  const next = status.closeRefusal
    ? `It cannot close yet: ${status.closeRefusal}`
    : `Next: yarn work close ${task.handle}`
  return `- ${task.handle}: ${task.title}${said}. ${next}`
}

function leftOpenSection(open: readonly WrittenEvent[]): Section {
  return { heading: '## Left open', items: linesOf(open, leftOpenLine), after: [], none: '(none)' }
}

/** The line of a thing put off, blocked or found: its date, the id `settled --event` takes, and what it is; none of another event. */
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

/** The text of `title` and `sections`, each section's items cut to its share of `MAX_STATUS_CHARACTERS`. */
function fitSectionsToRoom(title: string, sections: readonly Section[]): string {
  // What no cut touches: the title, each heading with its fixed lines and blank lines, and room for the cut notice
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

/** The characters of lines as they are written, each line with its newline. */
function charactersOf(lines: readonly string[]): number {
  return lines.reduce((sum, line) => {
    return sum + line.length + 1
  }, 0)
}

/** The items that fit in `room`, each cut to a line, at least the first two, then a line saying what was left out. */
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

/** The room of each section: the smallest wants are met first, the larger share what is left equally. */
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
