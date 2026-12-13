/**
 * The Inbox as rows: what waits on the owner, who is at work, the open pieces and what the order holds that no plan
 * does, each row one thing of the site's data with the words of its columns. Pure: the same facts and time give
 * the same rows.
 */
import type { SiteAgent } from '../../../src/server/siteFacts'
import type { SiteEventOf } from '../../../src/server/siteFacts'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteOrderLine } from '../../../src/server/siteFacts'
import type { SitePiece } from '../../../src/server/siteFacts'
import type { SiteQuestion } from '../../../src/server/siteFacts'
import { pieceState } from './pieceState'
import { spanShort } from './ages'

export type InboxGroup = 'needs' | 'work' | 'pieces' | 'next'
type Tone = 'attn' | 'run' | 'quiet' | 'done' | 'doubt' | 'err' | 'idle'

/** The one thing of the site's data a row stands for. */
type InboxThing =
  | { readonly kind: 'question'; readonly question: SiteQuestion }
  | { readonly kind: 'proposal'; readonly event: SiteEventOf<'law-proposal'> }
  | { readonly kind: 'doubt'; readonly event: SiteEventOf<'law-doubted'> }
  | { readonly kind: 'breach'; readonly event: SiteEventOf<'law-broken'> }
  | { readonly kind: 'putOff'; readonly event: SiteEventOf<'deferred'> }
  | { readonly kind: 'agent'; readonly agent: SiteAgent; readonly work?: string; readonly isQuiet: boolean }
  | { readonly kind: 'piece'; readonly piece: SitePiece }
  | { readonly kind: 'line'; readonly line: SiteOrderLine; readonly n: number; readonly at: string }

export type InboxRow = {
  /** What the address and the aria ids go by: `Q21`, an event's id, an agent's id, `w-12`, `order-3`. */
  readonly name: string
  /** What the first column says, and `y` copies: `Q21`, `LAW-5`, `builder`, `w-12`, `1`. */
  readonly label: string
  readonly group: InboxGroup
  readonly tone: Tone
  readonly mark: 'dot' | 'ring'
  readonly pill: string
  readonly title: string
  /** The short name of its piece, `w-12`, or none. */
  readonly piece: string
  /** The time its last column counts from. */
  readonly at: string
  /** Put off, or not begun: shown dim. */
  readonly isDim: boolean
  /** It waits on the owner: it counts in Needs you. */
  readonly needsYou: boolean
  /** An agent's files, as the live entry counts them. */
  readonly changes?: { readonly files: number; readonly plus: number; readonly minus: number }
  /** A piece's tasks done of all; none with no plan. */
  readonly progress?: { readonly done: number; readonly all: number }
  readonly thing: InboxThing
}

type Draft = Omit<InboxRow, 'needsYou' | 'isDim'> & { readonly isDim?: boolean; readonly rank?: number }

const PIECE_NAME = /^w-\d+/

/** `w-12` of a handle such as `w-12-search-index`; none for none. */
export function shortOf(handle: string | undefined): string {
  return handle?.match(PIECE_NAME)?.[0] ?? ''
}

function byRankThenAge(a: Draft, b: Draft): number {
  return (a.rank ?? 0) - (b.rank ?? 0) || a.at.localeCompare(b.at)
}

function questionRow(question: SiteQuestion): Draft {
  const { asked } = question
  const [pill, rank] = asked.holdsUp ? ['holds up', 0] : asked.kind === 'action' ? ['you do', 2] : ['decide', 1]
  return {
    name: asked.q === undefined ? asked.id : `Q${asked.q}`,
    label: asked.q === undefined ? 'Q' : `Q${asked.q}`,
    group: 'needs',
    tone: 'attn',
    mark: 'dot',
    pill: String(pill),
    title: asked.question,
    piece: shortOf(asked.work),
    at: asked.at,
    rank: Number(rank),
    thing: { kind: 'question', question },
  }
}

function proposalRow(event: SiteEventOf<'law-proposal'>): Draft {
  return {
    name: event.q === undefined ? event.id : `Q${event.q}`,
    label: event.q === undefined ? 'Q' : `Q${event.q}`,
    group: 'needs',
    tone: 'attn',
    mark: 'dot',
    pill: `${event.change} law?`,
    title: event.text,
    piece: shortOf(event.work),
    at: event.at,
    rank: 5,
    thing: { kind: 'proposal', event },
  }
}

function lawRow(event: SiteEventOf<'law-doubted'> | SiteEventOf<'law-broken'>, facts: SiteFacts): Draft {
  const law = facts.laws.find((one) => {
    return one.number === event.law
  })
  const isDoubt = event.type === 'law-doubted'
  const base = {
    name: event.id,
    label: `LAW-${event.law}`,
    group: 'needs',
    tone: isDoubt ? 'doubt' : 'err',
    mark: 'dot',
    pill: isDoubt ? 'in doubt' : 'broken',
    title: law?.law ?? (isDoubt ? event.missing : event.what),
    piece: shortOf(event.work),
    at: event.at,
    rank: isDoubt ? 3 : 4,
  } as const
  return event.type === 'law-doubted'
    ? { ...base, thing: { kind: 'doubt', event } }
    : { ...base, thing: { kind: 'breach', event } }
}

function putOffRow(event: SiteEventOf<'deferred'>): Draft {
  return {
    name: event.id,
    label: 'put off',
    group: 'needs',
    tone: 'idle',
    mark: 'ring',
    pill: 'until',
    title: `${event.what}, until ${event.until}`,
    piece: shortOf(event.work),
    at: event.at,
    isDim: true,
    rank: 6,
    thing: { kind: 'putOff', event },
  }
}

function needsRows(facts: SiteFacts): Draft[] {
  const { questions, proposals, doubts, breaches, putOff } = facts.open
  return [
    ...questions.map(questionRow),
    ...proposals.map(proposalRow),
    ...[...doubts, ...breaches].map((event) => {
      return lawRow(event, facts)
    }),
    ...putOff.map(putOffRow),
  ].sort(byRankThenAge)
}

function changesOf(facts: SiteFacts, agent: SiteAgent): InboxRow['changes'] {
  const files = facts.live[agent.id]?.files ?? []
  return files.length === 0
    ? undefined
    : {
        files: files.length,
        plus: files.reduce((sum, file) => {
          return sum + file.plus
        }, 0),
        minus: files.reduce((sum, file) => {
          return sum + file.minus
        }, 0),
      }
}

function agentRow(agent: SiteAgent, work: string | undefined, facts: SiteFacts, now: number): Draft {
  const live = facts.live[agent.id]
  const sign = Date.parse(live?.at ?? agent.joinedAt)
  const isQuiet = now - sign > facts.quietMs
  const last = live?.did ? `Last: ${live.did.what}` : undefined
  const doing = live?.doing?.what
  const title = (isQuiet ? (last ?? doing) : (doing ?? last)) ?? agent.what ?? 'no sign of life yet'
  const changes = isQuiet ? undefined : changesOf(facts, agent)
  return {
    name: agent.id,
    label: agent.role,
    group: 'work',
    tone: isQuiet ? 'quiet' : 'run',
    mark: 'dot',
    pill: isQuiet ? `quiet ${spanShort(now - sign)}` : 'at work',
    title,
    piece: shortOf(work),
    at: new Date(sign).toISOString(),
    ...(changes ? { changes } : {}),
    rank: isQuiet ? 1 : 0,
    thing: { kind: 'agent', agent, ...(work ? { work } : {}), isQuiet },
  }
}

function workRows(facts: SiteFacts, now: number): Draft[] {
  const ofPieces = facts.pieces
    .filter((piece) => {
      return !piece.closed
    })
    .flatMap((piece) => {
      return piece.agents.map((agent) => {
        return { agent, work: piece.handle as string | undefined }
      })
    })
  const alone = facts.agentsWithNoPiece.map((agent) => {
    return { agent, work: undefined }
  })
  return [...ofPieces, ...alone]
    .filter(({ agent }) => {
      return !agent.reported
    })
    .map(({ agent, work }) => {
      return agentRow(agent, work, facts, now)
    })
    .sort((a, b) => {
      return (a.rank ?? 0) - (b.rank ?? 0) || b.at.localeCompare(a.at)
    })
}

/** Tasks done of all; none when the piece has no plan. */
export function progressOf(piece: SitePiece): InboxRow['progress'] {
  return piece.tasks.length === 0
    ? undefined
    : {
        done: piece.tasks.filter((task) => {
          return task.state === 'done'
        }).length,
        all: piece.tasks.length,
      }
}

function pieceRow(piece: SitePiece, facts: SiteFacts, now: number): Draft {
  const state = pieceState(piece, facts, now)
  const progress = progressOf(piece)
  const isAllDone = progress !== undefined && progress.done === progress.all
  const [pill, tone] =
    state === 'run'
      ? ['running', 'run']
      : state === 'quiet'
        ? ['quiet', 'quiet']
        : isAllDone
          ? ['all done', 'done']
          : ['open', 'idle']
  return {
    name: `w-${piece.number}`,
    label: `w-${piece.number}`,
    group: 'pieces',
    tone: tone as Tone,
    mark: pill === 'open' ? 'ring' : 'dot',
    pill: pill as string,
    title: piece.title,
    piece: '',
    at: piece.newsAt,
    ...(progress ? { progress } : {}),
    thing: { kind: 'piece', piece },
  }
}

function pieceRows(facts: SiteFacts, now: number): Draft[] {
  return facts.pieces
    .filter((piece) => {
      return !piece.closed
    })
    .map((piece) => {
      return pieceRow(piece, facts, now)
    })
}

/** The lines of the order that no plan holds, each with its place in the whole order. */
function nextRows(facts: SiteFacts): Draft[] {
  const order = facts.order
  return (order?.lines ?? []).flatMap((line, index) => {
    return line.task === undefined && order
      ? [
          {
            name: `order-${index + 1}`,
            label: String(index + 1),
            group: 'next',
            tone: 'idle',
            mark: 'ring',
            pill: 'not begun',
            title: line.text,
            piece: shortOf(line.work),
            at: order.set.at,
            isDim: true,
            thing: { kind: 'line', line, n: index + 1, at: order.set.at },
          } as const,
        ]
      : []
  })
}

/** Every row of the Inbox, in the order of its groups: Needs you, At work, Pieces, Up next. */
export function rowsOf(facts: SiteFacts, now: number): InboxRow[] {
  return [...needsRows(facts), ...workRows(facts, now), ...pieceRows(facts, now), ...nextRows(facts)].map(
    ({ rank: _rank, isDim, ...draft }) => {
      return { ...draft, isDim: isDim ?? false, needsYou: draft.group === 'needs' && !isDim }
    }
  )
}

/** The event that stands for a row, when one does: what a `settled` names. */
function eventIdOf(thing: InboxThing): string | undefined {
  if (thing.kind === 'question') {
    return thing.question.asked.id
  }
  return 'event' in thing ? thing.event.id : undefined
}

const HOW: Readonly<Record<string, string>> = {
  'answered': 'answered',
  'done': 'done',
  'dropped': 'dropped',
  'made-a-law': 'made into a law',
  'refused': 'refused',
}
const WHO: Readonly<Record<string, string>> = { owner: 'you', lead: 'the lead', agent: 'an agent', hook: 'a hook' }

/** Who recorded something, in words: `the lead`, `you`. */
export function whoWords(by: string): string {
  return WHO[by] ?? by
}

/** What became of a row that left the list: by what the data says of it, in a sentence the pane can lead with. */
export function goneWords(row: InboxRow, facts: SiteFacts, clock: (iso: string) => string): string {
  const id = eventIdOf(row.thing)
  const settled = facts.events.findLast((event) => {
    return event.type === 'settled' && event.event === id
  })
  if (settled?.type === 'settled') {
    const answer = settled.answer ? `: ${settled.answer}` : ''
    return `${row.label} was ${HOW[settled.how] ?? settled.how} at ${clock(settled.at)} by ${whoWords(settled.by)}${answer}.`
  }
  if (row.thing.kind === 'agent') {
    return `${row.label} reported.`
  }
  if (row.thing.kind === 'piece') {
    return `${row.label} was closed.`
  }
  return row.thing.kind === 'line'
    ? `Line ${row.label} left the order: it was set anew, or a plan holds it now.`
    : `${row.label} is no longer open.`
}

/** The last question the owner answered: its number and when. */
export function lastAnswered(facts: SiteFacts): { readonly q: number; readonly at: string } | undefined {
  for (const event of facts.events.toReversed()) {
    const asked = event.type === 'settled' && event.how === 'answered' ? questionOf(event.event, facts) : undefined
    if (event.type === 'settled' && asked?.q !== undefined) {
      return { q: asked.q, at: event.at }
    }
  }
  return undefined
}

function questionOf(id: string, facts: SiteFacts): SiteEventOf<'awaiting-owner'> | undefined {
  const event = facts.events.find((one) => {
    return one.id === id
  })
  return event?.type === 'awaiting-owner' ? event : undefined
}

/** The agent that reported last, with the short name of its piece, `w-14`, or none. */
export function lastReported(facts: SiteFacts): { readonly agent: SiteAgent; readonly piece: string } | undefined {
  const all = [
    ...facts.pieces.flatMap((piece) => {
      return piece.agents.map((agent) => {
        return { agent, piece: shortOf(piece.handle) }
      })
    }),
    ...facts.agentsWithNoPiece.map((agent) => {
      return { agent, piece: '' }
    }),
  ].filter(({ agent }) => {
    return agent.reportedAt !== undefined
  })
  return all.sort((a, b) => {
    return (b.agent.reportedAt ?? '').localeCompare(a.agent.reportedAt ?? '')
  })[0]
}
