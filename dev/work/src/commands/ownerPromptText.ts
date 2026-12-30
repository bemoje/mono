import { questionName } from '../events/questions'
import type { Question } from '../events/questions'

// The fewest options a choice prompt takes
const PROMPT_OPTIONS_MIN = 2

type PromptOption = { readonly answer: string; readonly means: string }

type PromptContent = {
  readonly text: readonly string[]
  readonly recommended: string
  // The recommended first
  readonly options: readonly PromptOption[]
}

const PROPOSAL_OPTIONS: readonly PromptOption[] = [
  { answer: 'yes', means: 'Records the yes only: the law is yours to make on the site.' },
  { answer: 'no', means: 'Records the no: the laws stay as they are.' },
]

/** What is printed to say how to ask the owner a question, in a choice prompt in the chat that holds it. */
export function ownerPromptText(asked: Question): string {
  const name = String(questionName(asked))
  const { text, recommended, options } = contentOf(asked)
  const record = (answer: string) => {
    return `    yarn work event settled --event ${name} --how answered --answer ${shellQuoted(answer)}`
  }
  return [
    `Ask the owner ${name} now, in a choice prompt in the chat (not while a spec or a design is still talked through). First finish what does not depend on the answer: a prompt the owner closes ends your turn.`,
    '  Text of the prompt:',
    ...text.map((line) => {
      return `    ${line}`
    }),
    `    Recommended: ${recommended}`,
    '  Its options, label | description:',
    ...options.map((option, index) => {
      const mark = index === 0 ? ' (Recommended)' : ''
      return `    ${option.answer}${mark} | ${option.means}`
    }),
    ...(options.length < PROMPT_OPTIONS_MIN
      ? ['    (a prompt takes two at least: add one of your own that says no to it)']
      : []),
    '  Record what they pick or type (a question back is no answer: answer it):',
    ...options.map((option) => {
      return record(option.answer)
    }),
    record('<their words>'),
    '  Closed with no pick: they have seen it. Record nothing, do not ask again, and stop: the answer comes in the chat, or from the site (the prompt hook tells you with their next message, or they send /q).',
  ].join('\n')
}

function contentOf(asked: Question): PromptContent {
  if (asked.type === 'law-proposal') {
    const ofLaw = asked.law ? ` of LAW-${asked.law}` : ''
    return {
      text: [`Law proposal, ${asked.change}${ofLaw}: ${asked.text}`, `Reason: ${asked.reason}`],
      recommended: 'yes',
      options: PROPOSAL_OPTIONS,
    }
  }
  // The words are used only when there is one for each option
  const says = asked.says?.length === asked.options.length ? asked.says : undefined
  const options = asked.options.map((means, index) => {
    return { answer: says?.[index] ?? means, means }
  })
  return {
    text: [asked.question, ...(asked.how ? [`Steps: ${asked.how}`] : [])],
    // A question written without a pick has its recommended option first
    recommended: asked.pick ?? options[0]!.answer,
    options,
  }
}

// As one word of a POSIX shell, which expands nothing in it
function shellQuoted(word: string): string {
  return `'${word.replaceAll("'", String.raw`'\''`)}'`
}
