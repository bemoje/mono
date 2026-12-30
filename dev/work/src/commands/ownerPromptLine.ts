import type { Question } from '../events/questions'

type AskedQuestion = {
  readonly type: Question['type']
  readonly q: number
  /** No other question waited on the owner when it was asked. */
  readonly isFirstWaiting: boolean
  readonly isSiteRunning: boolean
}

/** What the choice prompt in the chat holds, by the type of the question. */
const PROMPT_OF_TYPE: Readonly<Record<Question['type'], string>> = {
  'awaiting-owner': 'its text; its options as the choices, the recommended first; and Wait',
  'law-proposal':
    "its text and reason; yes, no and Wait as the choices; a yes records the answer only, the law is the owner's to make on the site",
}

/**
 * The line `yarn work` prints to say how to prompt the owner of a question that waits, when a prompt is due. A site
 * that does not run means the owner is away, so the question itself is asked in the chat.
 */
export function ownerPromptLine({ type, q, isFirstWaiting, isSiteRunning }: AskedQuestion): string | undefined {
  if (!isSiteRunning) {
    return `The site is not running, so the owner is away: ask them Q${q} itself now, in a choice prompt in the chat (${PROMPT_OF_TYPE[type]}), and record their answer: yarn work event settled --event Q${q} --how answered --answer "<their words>"`
  }
  const isToConfirm = type === 'awaiting-owner' && isFirstWaiting
  return isToConfirm ? `Nothing else waits on the owner: prompt them now to confirm they saw Q${q}.` : undefined
}
