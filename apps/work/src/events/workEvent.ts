/**
 * What happens in the work, as typed events: what an event of each type holds. ../database/eventsTable.ts keeps them;
 * ./eventFields.ts is the one table of each type's fields, which checks an event and gives `yarn work event` its
 * options.
 */

/** Who records an event: a hook, Claude in the main checkout, a sub agent in a worktree of its own, the owner on the site. */
export const EVENT_WRITERS = ['hook', 'lead', 'agent', 'owner'] as const

interface WorkEventBase {
  /** `<milliseconds since 1970>-<8 hex digits>`: in order of time, never the same twice. */
  readonly id: string
  /** The time, as ISO text. */
  readonly at: string
  readonly by: (typeof EVENT_WRITERS)[number]
  /** The piece of work's handle. */
  readonly work?: string
  /** The agent's ID, as Claude Code gives it. */
  readonly agent?: string
  readonly session?: string
}

/** What a question is: a choice, or something only the owner can do or confirm. */
export const QUESTION_KINDS = ['decision', 'action'] as const
type QuestionKind = (typeof QUESTION_KINDS)[number]
/** How a piece of work may end. */
export const PIECE_OUTCOMES = ['done', 'given-up'] as const
export type PieceOutcome = (typeof PIECE_OUTCOMES)[number]
/** How a `settled` says a thing ended. */
export const SETTLED_HOWS = ['answered', 'done', 'dropped', 'made-a-law', 'refused'] as const
export type SettledHow = (typeof SETTLED_HOWS)[number]

/** What a question says, each part of which a `question-reworded` may say anew. */
interface RewordableFields {
  readonly question?: string
  readonly options?: readonly string[]
  readonly says?: readonly string[]
  readonly pick?: string
  readonly kind?: QuestionKind
  readonly why?: string
  readonly how?: string
  readonly holdsUp?: string
}
/** The fields of `RewordableFields`. */
export const REWORDABLE_FIELDS = ['question', 'options', 'says', 'pick', 'kind', 'why', 'how', 'holdsUp'] as const

type WorkEventBody =
  | { readonly type: 'session-started'; readonly how: string }
  | {
      readonly type: 'work-opened'
      readonly title: string
      /** Its design and plan, as paths from the main checkout: only an old event has them, a new piece's are in its folder. */
      readonly design?: string
      readonly plan?: string
      /** Which of the plan's tasks are its own; all of them when none are said. */
      readonly tasks?: readonly number[]
    }
  | {
      readonly type: 'agent-dispatched'
      readonly what: string
      readonly role?: string
      /** The kind of agent, as Claude Code names it (`general-purpose`, `Explore`). */
      readonly kind?: string
      readonly model?: string
    }
  | { readonly type: 'agent-joined'; readonly role: string; readonly what?: string }
  | { readonly type: 'agent-reported'; readonly did: string; readonly needs?: string; readonly kind?: string }
  | { readonly type: 'work-closed'; readonly outcome: PieceOutcome }
  | {
      readonly type: 'awaiting-owner'
      readonly q?: number
      /** One line that reads cold, with no news of the moment in it: the news goes in `why`. */
      readonly question: string
      /** What each option means, one line each. */
      readonly options: readonly string[]
      /** What the owner types for each option, a word or two, in the order of `options`. */
      readonly says?: readonly string[]
      readonly pick?: string
      /** A choice (`decision`), or something only the owner can do or confirm (`action`). */
      readonly kind?: QuestionKind
      readonly why?: string
      /** An action's steps: the command, the page. */
      readonly how?: string
      /** What is held up or wrong while it is open. */
      readonly holdsUp?: string
    }
  | ({
      /** A question said anew, in part or in whole: what it names replaces the question's own, the newest last. */
      readonly type: 'question-reworded'
      /** The question, by its number: `Q15`. */
      readonly of: string
    } & RewordableFields)
  | { readonly type: 'deferred'; readonly what: string; readonly until: string }
  | {
      readonly type: 'law-proposal'
      readonly q?: number
      readonly change: 'new' | 'change' | 'repeal'
      readonly law?: number
      readonly text: string
      readonly reason: string
    }
  | { readonly type: 'law-doubted'; readonly law: number; readonly missing: string }
  | { readonly type: 'law-broken'; readonly law: number; readonly what: string; readonly done: string }
  | { readonly type: 'blocked'; readonly on: string }
  | { readonly type: 'found'; readonly where: string; readonly what: string }
  | {
      readonly type: 'settled'
      /** The id of the event that is over. */
      readonly event: string
      readonly how: SettledHow
      readonly answer?: string
    }
  | { readonly type: 'decision'; readonly what: string; readonly who: 'owner' | 'lead'; readonly why: string }
  | { readonly type: 'order-set'; readonly list: readonly string[] }
  | { readonly type: 'note'; readonly text: string }
  /** A task of the piece's plan finished with no commit that names it. */
  | { readonly type: 'task-done'; readonly work: string; readonly task: number; readonly why: string }
  /** A commit of the piece with no `Task:` line: it carries `task`, or no task when none is given. */
  | { readonly type: 'commit-placed'; readonly work: string; readonly commit: string; readonly task?: number }

export type WorkEvent = WorkEventBase & WorkEventBody
/** An event before it is written: no id, no time, no question number. */
export type NewWorkEvent = Omit<WorkEventBase, 'id' | 'at'> & WorkEventBody
export type WorkEventType = WorkEvent['type']
