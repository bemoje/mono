/**
 * The owner's answers: a line of the owner's message that begins `Q<number>`, then a colon or a space, answers that
 * question. The `UserPromptSubmit` hook (../hooks/userPromptSubmit.ts) records what `settlementsOfAnswers` gives and
 * tells the lead.
 */
import type { NewWorkEvent } from './workEvent'
import type { WorkEvent } from './workEvent'
import { dayOf } from './dayOf'
import { findQuestion } from './questions'
import { questionAsReworded } from './questions'

/** The events to record for a message of the owner's, and what to tell the lead: each answered question settled, a number nobody asked or one settled before said and not guessed at. */
export function settlementsOfAnswers(
  message: string,
  events: readonly WorkEvent[]
): { events: NewWorkEvent[]; say: string } {
  const out: NewWorkEvent[] = []
  const lines: string[] = []
  const seen = new Set<number>()
  for (const { q, answer } of answerLinesOf(message)) {
    if (seen.has(q)) {
      lines.push(`Q${q} is answered twice in this message: the first answer is recorded, the other is not.`)
      continue
    }
    seen.add(q)
    const asked = findQuestion(events, q)
    if (!asked) {
      lines.push(`Q${q}: no question has that number, so nothing is recorded. Ask the owner which one was meant.`)
      continue
    }
    if (asked.settled) {
      const before = asked.settled.type === 'settled' ? asked.settled.answer : undefined
      lines.push(
        `Q${q} was settled before (${dayOf(asked.settled.at)}${before ? `: ${before}` : ''}), so the new answer "${answer}" is not recorded. Ask the owner whether it changes.`
      )
      continue
    }
    const what =
      asked.event.type === 'awaiting-owner'
        ? questionAsReworded(events, asked.event).question
        : asked.event.type === 'law-proposal'
          ? asked.event.text
          : ''
    if (asksBack(answer)) {
      lines.push(
        `Q${q}: the owner asks back: "${answer}" (the question: ${what}). That is no answer, so Q${q} stays open and nothing is recorded: answer them, and say the question anew if it was unclear (yarn work event question-reworded --of Q${q}).`
      )
      continue
    }
    out.push({ type: 'settled', by: 'hook', event: asked.event.id, how: 'answered', answer })
    lines.push(`Q${q} is answered: ${answer} (the question: ${what}). It is recorded as settled.`)
  }
  return { events: out, say: lines.join('\n') }
}

/** The lines of a message that answer a question. */
export function answerLinesOf(message: string): { q: number; answer: string }[] {
  return message.split(/\r?\n/).flatMap((line) => {
    const match = /^\s*Q(\d+)(?::\s*|\s+)(\S.*?)\s*$/i.exec(line)
    return match ? [{ q: Number(match[1]), answer: match[2]! }] : []
  })
}

/** Whether an answer is itself a question (it ends in a question mark): the owner asks back, and nothing is settled. */
function asksBack(reply: string): boolean {
  return /\?\s*$/.test(reply)
}
