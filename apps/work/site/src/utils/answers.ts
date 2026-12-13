/**
 * What the owner's answers and settlings say: the text an answer sends, and the words of a refusal. Pure.
 */
import { ApiError } from '../api/workApi'
import type { SiteEventOf } from '../../../src/server/siteFacts'
import type { SiteQuestion } from '../../../src/server/siteFacts'
import type { ConnectionLoss } from '../stores/siteData'
import type { SiteSettlement } from '../../../src/server/siteFacts'
import { clockTime } from './times'
import { whoWords } from './inboxRows'

/** What the server takes of an answer to a number. */
export type AnswerOption = { readonly say?: string; readonly means: string; readonly isPick: boolean }

/** A question or a law proposal, as the pane answers it: by its number, with its options. */
export type Answerable = {
  /** The row's name, which keys the drafts. */
  readonly name: string
  /** `Q21`; the server finds the question by it. None for a question of the old shape, which has no number. */
  readonly number?: string
  readonly options: readonly AnswerOption[]
  /** An action's steps. */
  readonly how?: string
  /** Something only the owner can do: answering it with nothing says it is done. */
  readonly isAction: boolean
  readonly isProposal: boolean
}

/** Why a write did not go through, in the words the pane gives it. */
export type Refusal = { readonly head: string; readonly reason: string }

/** What the server is asked: a question is answered, a thing settled, a piece closed or opened, an event recorded. */
export type WriteKind = 'answer' | 'settle' | 'close' | 'open' | 'record'

/** How long a write or a search waits for the server before it fails. */
export const REQUEST_TIMEOUT_MS = 10_000
const SECOND_MS = 1000
/** That the server was started again, as the status bar says it; a sentence elsewhere. */
export const RESTARTED_WORDS = 'the server was started again: reload this page to go on'
const RESTARTED_SENTENCE = `${RESTARTED_WORDS.charAt(0).toUpperCase()}${RESTARTED_WORDS.slice(1)}.`
const PROPOSAL_OPTIONS: readonly AnswerOption[] = [
  { say: 'yes', means: 'Make it so.', isPick: false },
  { say: 'no', means: 'Leave the laws as they are.', isPick: false },
]
const SETTLED_WHERE: Readonly<Record<string, string>> = { owner: 'by you', lead: 'in the chat' }
const REFUSAL_HEADS: Readonly<Record<WriteKind, string>> = {
  answer: 'Not answered.',
  settle: 'Not recorded.',
  close: 'Not closed.',
  open: 'Not opened.',
  record: 'Not recorded.',
}

/** The option that is Claude's pick: the one the pick names by its word or its meaning. */
export function isPickedOption(
  asked: SiteEventOf<'awaiting-owner'>,
  index: number,
  says: readonly string[] | undefined
): boolean {
  const named = asked.pick?.trim().toLowerCase()
  return (
    named !== undefined &&
    [says?.[index], asked.options[index]].some((one) => {
      return one?.trim().toLowerCase() === named
    })
  )
}

/**
 * A question as the pane answers it. The words an option has are used only when there is one per option.
 *
 * @param name - The row's name: it keys the drafts.
 */
export function answerableOfQuestion(question: SiteQuestion, name: string): Answerable {
  const { asked } = question
  const says = asked.says?.length === asked.options.length ? asked.says : undefined
  return {
    name,
    ...(asked.q === undefined ? {} : { number: `Q${asked.q}` }),
    options: asked.options.map((means, index) => {
      const say = says?.[index]
      return { ...(say ? { say } : {}), means, isPick: isPickedOption(asked, index, says) }
    }),
    ...(asked.how ? { how: asked.how } : {}),
    isAction: asked.kind === 'action',
    isProposal: false,
  }
}

/** A law proposal as the pane answers it: yes or no. */
export function answerableOfProposal(event: SiteEventOf<'law-proposal'>, name: string): Answerable {
  return {
    name,
    ...(event.q === undefined ? {} : { number: `Q${event.q}` }),
    options: PROPOSAL_OPTIONS,
    isAction: false,
    isProposal: true,
  }
}

/** What an answer says: the chosen option's word, then what the owner wrote after a comma. */
export function answerText(chosen: AnswerOption | undefined, words: string): string {
  const word = chosen ? (chosen.say ?? chosen.means) : ''
  const typed = words.trim()
  return word && typed ? `${word}, ${typed}` : word || typed
}

/** What settled a thing, in a sentence: `Q21 was settled at 11:04 in the chat: "build".` */
function settledWords(label: string, settled: SiteSettlement): string {
  const by = SETTLED_WHERE[settled.by] ?? `by ${whoWords(settled.by)}`
  const how = settled.how === 'answered' ? '' : ` (${settled.how})`
  const answer = settled.answer ? `: "${settled.answer}"` : ''
  return `${label} was settled at ${clockTime(settled.at)} ${by}${how}${answer}.`
}

/** Why nothing can be sent while the server is not live. */
export function notLiveWords(loss: ConnectionLoss | undefined): string {
  return loss?.why === 'restarted' ? RESTARTED_SENTENCE : 'Nothing can be sent until the server is back.'
}

function withoutFinalPeriod(error: string): string {
  return error.replace(/\.$/, '')
}

/** A write that failed: what the owner calls it (`Q21`), what it asked, and whether it was given up for no answer. */
type FailedWrite = { readonly label: string; readonly doing: WriteKind; readonly timedOut: boolean }

/**
 * Why a write failed, for what the owner saw it for: the server's reason, or that it did not answer.
 *
 * @param write - `timedOut`: no answer came within `REQUEST_TIMEOUT_MS`; else the server could not be reached.
 */
export function refusalOf(thrown: unknown, write: FailedWrite): Refusal {
  const { label, doing, timedOut } = write
  const head = REFUSAL_HEADS[doing]
  if (thrown instanceof ApiError && thrown.settled) {
    return { head, reason: settledWords(label, thrown.settled) }
  }
  if (thrown instanceof ApiError && thrown.isRestarted) {
    return { head, reason: RESTARTED_SENTENCE }
  }
  if (thrown instanceof ApiError) {
    return { head, reason: `The server said: ${withoutFinalPeriod(thrown.message)}.` }
  }
  const noWord = timedOut
    ? `The server gave no answer in ${REQUEST_TIMEOUT_MS / SECOND_MS} s.`
    : 'The server cannot be reached.'
  return { head, reason: `${noWord} It may have recorded it: the list shows it if it did.` }
}
