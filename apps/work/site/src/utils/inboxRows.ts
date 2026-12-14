/**
 * The Inbox as rows: what waits on the owner, the open pieces, who is at work and what the order holds that no plan
 * does, each row one thing of the site's data with the words of its columns. Pure: the same facts and time give
 * the same rows.
 */
import type { SiteAgent } from '../../../src/server/siteFacts'
import type { SiteEventOf } from '../../../src/server/siteFacts'
import type { SiteFacts } from '../../../src/server/siteFacts'
import type { SiteOrderLine } from '../../../src/server/siteFacts'
import type { SitePiece } from '../../../src/server/siteFacts'
import type { SiteQuestion } from '../../../src/server/siteFacts'
import type { PiecePlace } from './pieceNames'
import type { TaskProgress } from './pieceLook'
import type { ListChip } from './listChips'
import type { Mark } from './look'
import type { Tone } from './look'
import { pieceLook } from './pieceLook'
import { stageWords } from './pieceLook'
import { taskProgress } from './pieceLook'
import { agentTitle } from './agentSign'
import { isAgentQuiet } from './agentSign'
import { lastSignOf } from './agentSign'
import { pieceAgentState } from './pieceLook'
import { pieceNameOf } from './pieceNames'
import { questionLabel } from './questionNames'
import { questionRowName } from './questionNames'
import { shortPieceName } from './pieceNames'
import { lineTotals } from './fileChanges'
import { shortSpan } from './times'
import { shortenedText } from '../../../src/shortenedText'

export type InboxGroup = 'pieces' | 'work' | 'needs' | 'next'

/** The groups of the Inbox, in the order the list shows them and the keys move through them. */
export const INBOX_GROUPS: readonly { readonly id: InboxGroup; readonly title: string; readonly note?: string }[] =
  [
    { id: 'needs', title: 'Needs you', note: 'what holds work up first' },
    { id: 'pieces', title: 'Pieces' },
    { id: 'work', title: 'At work' },
    { id: 'next', title: 'Up next', note: 'your order, lines no plan holds' },
  ]

/** Which group a chip shows: none narrows nothing; Up next has no chip. */
export type InboxChip = '' | Exclude<InboxGroup, 'next'>

/** The chips of the Inbox, in the order of its groups: what each narrows to, and its words. */
export const INBOX_CHIPS: readonly ListChip<InboxChip>[] = [
  { id: '', label: 'Everything' },
  ...INBOX_GROUPS.flatMap(({ id, title }) => {
    return id === 'next' ? [] : [{ id, label: title }]
  }),
]

/** The one thing of the site's data a row stands for. */
export type InboxThing =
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
  readonly mark: Mark
  readonly pill: string
  readonly title: string
  /** The name of its piece, `w-12`, or none. */
  readonly pieceName: PiecePlace | ''
  /** The handle of its piece, or none. */
  readonly pieceHandle: string
  /** The time its last column counts from. */
  readonly at: string
  /** Put off, or not begun: shown dim. */
  readonly isDim: boolean
  /** It waits on the owner: it counts in Needs you. */
  readonly needsYou: boolean
  /** An agent's files, as its activity counts them. */
  readonly changes?: { readonly files: number; readonly plus: number; readonly minus: number }
  /** A piece's tasks done of all; none with no plan. */
  readonly progress?: TaskProgress
  /** A piece's stage in a few words: `task 2 of 3`, `your review`. */
  readonly stage?: string
  readonly thing: InboxThing
}

type RowDraft = Omit<InboxRow, 'needsYou' | 'isDim'> & { readonly isDim?: boolean; readonly rank?: number }

/** What waits longest first. */
function byRankThenAge(a: RowDraft, b: RowDraft): number {
  return (a.rank ?? 0) - (b.rank ?? 0) || a.at.localeCompare(b.at)
}

/** What came in last first. */
function byRankThenNewest(a: RowDraft, b: RowDraft): number {
  return (a.rank ?? 0) - (b.rank ?? 0) || b.at.localeCompare(a.at)
}

/** A row's piece, by the handle an event or an agent names. */
function pieceOfRow(handle: string | undefined): Pick<InboxRow, 'pieceName' | 'pieceHandle'> {
  return { pieceName: shortPieceName(handle), pieceHandle: handle ?? '' }
}

/** How a question waits on the owner: what its pill says, and how high it ranks. */
function questionStanding(asked: SiteEventOf<'awaiting-owner'>): { readonly pill: string; readonly rank: number } {
  if (asked.holdsUp) {
    return { pill: 'holds up', rank: 0 }
  }
  return asked.kind === 'action' ? { pill: 'you do', rank: 2 } : { pill: 'decide', rank: 1 }
}

function questionRow(question: SiteQuestion): RowDraft {
  const { asked } = question
  const { pill, rank } = questionStanding(asked)
  return {
    name: questionRowName(asked),
    label: questionLabel(asked),
    group: 'needs',
    tone: 'attn',
    mark: 'dot',
    pill,
    title: asked.question,
    ...pieceOfRow(asked.work),
    at: asked.at,
    rank,
    thing: { kind: 'question', question },
  }
}

function proposalRow(event: SiteEventOf<'law-proposal'>): RowDraft {
  return {
    name: questionRowName(event),
    label: questionLabel(event),
    group: 'needs',
    tone: 'attn',
    mark: 'dot',
    pill: `${event.change} law?`,
    title: event.text,
    ...pieceOfRow(event.work),
    at: event.at,
    rank: 5,
    thing: { kind: 'proposal', event },
  }
}

function lawMatterRow(event: SiteEventOf<'law-doubted'> | SiteEventOf<'law-broken'>, facts: SiteFacts): RowDraft {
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
    ...pieceOfRow(event.work),
    at: event.at,
    rank: isDoubt ? 3 : 4,
  } as const
  return event.type === 'law-doubted'
    ? { ...base, thing: { kind: 'doubt', event } }
    : { ...base, thing: { kind: 'breach', event } }
}

/** The most of what was put off a row's label keeps: it names the row in its first column, the gone notice and a copy. */
const PUT_OFF_LABEL_MAX_LENGTH = 40

function putOffRow(event: SiteEventOf<'deferred'>): RowDraft {
  return {
    name: event.id,
    label: shortenedText(event.what.replace(/\s+/g, ' ').trim(), PUT_OFF_LABEL_MAX_LENGTH),
    group: 'needs',
    tone: 'idle',
    mark: 'ring',
    pill: 'put off',
    title: `${event.what}, until ${event.until}`,
    ...pieceOfRow(event.work),
    at: event.at,
    isDim: true,
    rank: 6,
    thing: { kind: 'putOff', event },
  }
}

function needsRows(facts: SiteFacts): RowDraft[] {
  const { questions, proposals, doubts, breaches, putOff } = facts.open
  return [
    ...questions.map(questionRow),
    ...proposals.map(proposalRow),
    ...[...doubts, ...breaches].map((event) => {
      return lawMatterRow(event, facts)
    }),
    ...putOff.map(putOffRow),
  ].sort(byRankThenAge)
}

function atWorkRows(facts: SiteFacts, now: number): RowDraft[] {
  const ofPieces = facts.pieces
    .filter((piece) => {
      return !piece.closed
    })
    .flatMap((piece) => {
      return piece.agents.map((agent): AgentOfPiece => {
        return { agent, work: piece.handle }
      })
    })
  const alone = facts.agentsWithNoPiece.map((agent): AgentOfPiece => {
    return { agent, work: undefined }
  })
  return [...ofPieces, ...alone]
    .filter(({ agent }) => {
      return !agent.reported
    })
    .map((atWork) => {
      return agentRow(atWork, facts, now)
    })
    .sort(byRankThenNewest)
}

/** An agent, and the handle of its piece, or none. */
type AgentOfPiece = { readonly agent: SiteAgent; readonly work: string | undefined }

function agentRow(atWork: AgentOfPiece, facts: SiteFacts, now: number): RowDraft {
  const { agent, work } = atWork
  const sign = Date.parse(lastSignOf(agent, facts))
  const isQuiet = isAgentQuiet(agent, facts, now)
  const changes = isQuiet ? undefined : agentChanges(facts, agent)
  return {
    name: agent.id,
    label: agent.role,
    group: 'work',
    tone: isQuiet ? 'quiet' : 'run',
    mark: 'dot',
    pill: isQuiet ? `quiet ${shortSpan(now - sign)}` : 'at work',
    title: agentTitle(agent, facts, isQuiet),
    ...pieceOfRow(work),
    at: new Date(sign).toISOString(),
    ...(changes ? { changes } : {}),
    rank: isQuiet ? 1 : 0,
    thing: { kind: 'agent', agent, ...(work ? { work } : {}), isQuiet },
  }
}

function agentChanges(facts: SiteFacts, agent: SiteAgent): InboxRow['changes'] {
  const files = facts.live[agent.id]?.files ?? []
  return files.length === 0 ? undefined : { files: files.length, ...lineTotals(files) }
}

function openPieceRows(facts: SiteFacts, now: number): RowDraft[] {
  return facts.pieces
    .filter((piece) => {
      return !piece.closed
    })
    .map((piece) => {
      return pieceRow(piece, facts, now)
    })
}

function pieceRow(piece: SitePiece, facts: SiteFacts, now: number): RowDraft {
  const state = pieceAgentState(piece, facts, now)
  const progress = taskProgress(piece)
  const { pill, tone, mark } = pieceLook(piece, state, progress)
  return {
    name: pieceNameOf(piece),
    label: pieceNameOf(piece),
    group: 'pieces',
    tone,
    mark,
    pill,
    title: piece.title,
    pieceName: '',
    pieceHandle: piece.handle,
    at: piece.newsAt,
    ...(progress ? { progress } : {}),
    stage: stageWords(piece),
    thing: { kind: 'piece', piece },
  }
}

/** The lines of the order that no plan holds, each with its place in the whole order. */
function upNextRows(facts: SiteFacts): RowDraft[] {
  const order = facts.order
  return (order?.lines ?? []).flatMap((line, index) => {
    return line.task === undefined && !line.tasks && order
      ? [
          {
            name: `order-${index + 1}`,
            label: String(index + 1),
            group: 'next',
            tone: 'idle',
            mark: 'ring',
            pill: 'not begun',
            title: line.text,
            ...pieceOfRow(line.work),
            at: order.set.at,
            isDim: true,
            thing: { kind: 'line', line, n: index + 1, at: order.set.at },
          } as const,
        ]
      : []
  })
}

const ROWS_OF_GROUP: Readonly<Record<InboxGroup, (facts: SiteFacts, now: number) => RowDraft[]>> = {
  pieces: openPieceRows,
  work: atWorkRows,
  needs: needsRows,
  next: upNextRows,
}

/**
 * Every row of the Inbox, in the order of its groups (`INBOX_GROUPS`).
 *
 * @param now - Milliseconds since the epoch.
 */
export function inboxRows(facts: SiteFacts, now: number): InboxRow[] {
  return INBOX_GROUPS.flatMap((group) => {
    return ROWS_OF_GROUP[group.id](facts, now)
  }).map(({ rank: _rank, isDim, ...draft }) => {
    return { ...draft, isDim: isDim ?? false, needsYou: draft.group === 'needs' && !isDim }
  })
}

/** Whether a group's count counts the row: a thing put off waits on nobody. */
export function isCountedRow(row: InboxRow): boolean {
  return row.group !== 'needs' || row.needsYou
}

/** The names of every row of the Inbox: what the address may select. */
export function inboxRowNames(facts: SiteFacts): string[] {
  // The names are of the things, not of the time: any time gives them
  return inboxRows(facts, 0).map((row) => {
    return row.name
  })
}
