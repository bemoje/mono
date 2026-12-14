/** A question or a law proposal as the pane answers it, and the text an answer sends. Pure. */
import type { InboxRow } from './inboxRows'
import type { SiteEvent } from '../../../src/server/siteFacts'
import type { SiteEventOf } from '../../../src/server/siteFacts'
import type { SiteQuestion } from '../../../src/server/siteFacts'
import { questionName } from './questionNames'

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

const PROPOSAL_OPTIONS: readonly AnswerOption[] = [
  { say: 'yes', means: 'Make it so.', isPick: false },
  { say: 'no', means: 'Leave the laws as they are.', isPick: false },
]

/** A row of the Inbox as the pane answers it: a question or a law proposal; none for another row. */
export function answerableOf(row: InboxRow): Answerable | undefined {
  if (row.thing.kind === 'question') {
    return answerableOfQuestion(row.thing.question, row.name)
  }
  return row.thing.kind === 'proposal' ? answerableOfProposal(row.thing.event, row.name) : undefined
}

/** What an answer says: the chosen option's word, then what the owner wrote after a comma. */
export function answerText(chosen: AnswerOption | undefined, words: string): string {
  const word = chosen ? (chosen.say ?? chosen.means) : ''
  const typed = words.trim()
  return word && typed ? `${word}, ${typed}` : word || typed
}

/** A question as the pane answers it. The words an option has are used only when there is one per option. */
function answerableOfQuestion(question: SiteQuestion, name: string): Answerable {
  const { asked } = question
  const says = asked.says?.length === asked.options.length ? asked.says : undefined
  return {
    name,
    ...numberOf(asked),
    options: asked.options.map((means, index) => {
      const say = says?.[index]
      return { ...(say ? { say } : {}), means, isPick: isPickedOption(asked, index, says) }
    }),
    ...(asked.how ? { how: asked.how } : {}),
    isAction: asked.kind === 'action',
    isProposal: false,
  }
}

/**
 * The option that is Claude's pick: the one the pick names by its word or its meaning, before the reason that follows
 * a colon (`amber: it warns`).
 *
 * @param says - The word of each option, one per option; none when the question gives none.
 */
function isPickedOption(
  asked: SiteEventOf<'awaiting-owner'>,
  index: number,
  says: readonly string[] | undefined
): boolean {
  if (asked.pick === undefined) {
    return false
  }
  const named = leadOf(asked.pick)
  const option = asked.options[index] ?? ''
  return [says?.[index], option, leadOf(option)].some((one) => {
    return one?.trim().toLowerCase() === named
  })
}

/** A text's words before its first colon, lower-case: the option or pick it names without its reason. */
function leadOf(text: string): string {
  return text.split(':')[0].trim().toLowerCase()
}

/** A law proposal as the pane answers it: yes or no. */
function answerableOfProposal(event: SiteEventOf<'law-proposal'>, name: string): Answerable {
  return {
    name,
    ...numberOf(event),
    options: PROPOSAL_OPTIONS,
    isAction: false,
    isProposal: true,
  }
}

function numberOf(event: SiteEvent): Pick<Answerable, 'number'> {
  const number = questionName(event)
  return number === undefined ? {} : { number }
}
