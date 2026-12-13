/** Why a write of the owner's did not go through, in the words the pane gives it. Pure. */
import type { ConnectionLoss } from '../api/connectionLoss'
import type { SiteSettlement } from '../../../src/server/siteFacts'
import { ApiError } from '../api/ApiError'
import { NO_ANSWER_WORDS } from '../api/requestFailure'
import { ago } from './times'
import { clockTime } from './times'
import { isRequestTimeout } from '../api/requestFailure'
import { whoWords } from './settlements'

/** Why a write did not go through, in the words the pane gives it. */
export type Refusal = { readonly head: string; readonly reason: string }

/** What the server is asked: a question is answered, a thing settled, a piece closed or opened, an event recorded. */
export type WriteKind = 'answer' | 'settle' | 'close' | 'open' | 'record'

/** A write that failed: what the owner calls it (`Q21`), and what it asked. */
type FailedWrite = { readonly label: string; readonly kind: WriteKind }

/** That the server was started again, as the status bar says it; a sentence elsewhere. */
export const RESTARTED_WORDS = 'the server was started again: reload this page to go on'
const RESTARTED_SENTENCE = sentenceOf(RESTARTED_WORDS)
const SETTLED_WHERE: Readonly<Record<string, string>> = { owner: 'by you', lead: 'in the chat' }
const REFUSAL_HEADS: Readonly<Record<WriteKind, string>> = {
  answer: 'Not answered.',
  settle: 'Not recorded.',
  close: 'Not closed.',
  open: 'Not opened.',
  record: 'Not recorded.',
}

/** Why a write failed, for what the owner saw it for: the server's reason, or that it did not answer. */
export function refusalOf(thrown: unknown, write: FailedWrite): Refusal {
  const head = REFUSAL_HEADS[write.kind]
  if (thrown instanceof ApiError && thrown.settled) {
    return { head, reason: settledWords(write.label, thrown.settled) }
  }
  if (thrown instanceof ApiError && thrown.isRestarted) {
    return { head, reason: RESTARTED_SENTENCE }
  }
  if (thrown instanceof ApiError) {
    return { head, reason: `The server said: ${withoutFinalPeriod(thrown.message)}.` }
  }
  const noWord = isRequestTimeout(thrown) ? sentenceOf(NO_ANSWER_WORDS) : 'The server cannot be reached.'
  return { head, reason: `${noWord} It may have recorded it: the list shows it if it did.` }
}

/**
 * Why the console is not live, as the status bar says it: the server was started again, refused, or stopped, and
 * since when; none while it is live.
 *
 * @param madeAt - When the facts shown were made; none when none came.
 * @param now - Milliseconds since the epoch.
 */
export function connectionLossWords(
  loss: ConnectionLoss | undefined,
  madeAt: string | undefined,
  now: number
): string {
  if (!loss) {
    return ''
  }
  if (loss.why === 'restarted') {
    return RESTARTED_WORDS
  }
  if (loss.why === 'said') {
    return loss.said
  }
  const stopped = `server stopped ${ago(now, new Date(loss.at).toISOString())}`
  return madeAt
    ? `${stopped}, shown as of ${clockTime(madeAt)}, nothing can be sent`
    : `${stopped}, nothing is shown`
}

/** Why nothing can be sent while the server is not live. */
export function notLiveWords(loss: ConnectionLoss | undefined): string {
  return loss?.why === 'restarted' ? RESTARTED_SENTENCE : 'Nothing can be sent until the server is back.'
}

/** What settled a thing, in a sentence: `Q21 was settled at 11:04 in the chat: "build".` */
function settledWords(label: string, settled: SiteSettlement): string {
  const by = SETTLED_WHERE[settled.by] ?? `by ${whoWords(settled.by)}`
  const how = settled.how === 'answered' ? '' : ` (${settled.how})`
  const answer = settled.answer ? `: "${settled.answer}"` : ''
  return `${label} was settled at ${clockTime(settled.at)} ${by}${how}${answer}.`
}

function sentenceOf(words: string): string {
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}.`
}

function withoutFinalPeriod(error: string): string {
  return error.replace(/\.$/, '')
}
