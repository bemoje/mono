/**
 * The owner's answers: a line of the owner's message that begins `Q<number>`, then a colon or a space, answers that
 * question. The `UserPromptSubmit` hook (../hooks/userPromptSubmit.ts) records what `answersToRecord` gives and tells
 * the lead.
 */
import type { NewWorkEvent } from './workEvent'
import type { WorkEvent } from './workEvent'
import { dayOf } from './dayOf'
import { findQuestion } from './questions'
import { questionTextOf } from './questions'

const ANSWER_LINE_PATTERN = /^\s*Q(\d+)(?::\s*|\s+)(\S.*?)\s*$/i

type AnswerLine = { readonly q: number; readonly answer: string }

/** The events to record for a message of the owner's, and what to tell the lead: each answered question settled, a number nobody asked or one settled before said and not guessed at. */
export function answersToRecord(
  message: string,
  events: readonly WorkEvent[]
): { events: NewWorkEvent[]; say: string } {
  const settledEvents: NewWorkEvent[] = []
  const toldLines: string[] = []
  const answeredNumbers = new Set<number>()
  for (const line of answerLinesOf(message)) {
    if (answeredNumbers.has(line.q)) {
      toldLines.push(
        `Q${line.q} is answered twice in this message: the first answer is recorded, the other is not.`
      )
      continue
    }
    answeredNumbers.add(line.q)
    const outcome = outcomeOfAnswer(events, line)
    settledEvents.push(...(outcome.event ? [outcome.event] : []))
    toldLines.push(outcome.line)
  }
  return { events: settledEvents, say: toldLines.join('\n') }
}

/** What one answer comes to: the `settled` to record when it settles its question, and the line to tell the lead. */
function outcomeOfAnswer(
  events: readonly WorkEvent[],
  { q, answer }: AnswerLine
): { event?: NewWorkEvent; line: string } {
  const asked = findQuestion(events, q)
  if (!asked) {
    return {
      line: `Q${q}: no question has that number, so nothing is recorded. Ask the owner which one was meant.`,
    }
  }
  if (asked.settled) {
    const before = asked.settled.answer
    return {
      line: `Q${q} was settled before (${dayOf(asked.settled.at)}${before ? `: ${before}` : ''}), so the new answer "${answer}" is not recorded. Ask the owner whether it changes.`,
    }
  }
  const what = questionTextOf(events, asked.event)
  if (asksBack(answer)) {
    return {
      line: `Q${q}: the owner asks back: "${answer}" (the question: ${what}). That is no answer, so Q${q} stays open and nothing is recorded: answer them, and say the question anew if it was unclear (yarn work event question-reworded --of Q${q}).`,
    }
  }
  return {
    event: { type: 'settled', by: 'hook', event: asked.event.id, how: 'answered', answer },
    line: `Q${q} is answered: ${answer} (the question: ${what}). It is recorded as settled.`,
  }
}

/** The lines of a message that answer a question. */
export function answerLinesOf(message: string): AnswerLine[] {
  return message.split(/\r?\n/).flatMap((line) => {
    const [, digits, answer = ''] = ANSWER_LINE_PATTERN.exec(line) ?? []
    return digits === undefined ? [] : [{ q: Number(digits), answer }]
  })
}

/** Whether a message has a line that answers a question. */
export function hasAnswerLine(message: string): boolean {
  return answerLinesOf(message).length > 0
}

/** Whether an answer is itself a question (it ends in a question mark): the owner asks back, and nothing is settled. */
function asksBack(reply: string): boolean {
  return /\?\s*$/.test(reply)
}
