import type { RunGit } from '../git/runGit'
import { additionalContextOutput } from './hookOutput'
import { appendEvents } from '../database/eventsTable'
import { isObject } from '@bemoje/is/isObject'
import { pruneEventsAndWriteStatus } from '../status/statusFile'
import { takeOwnerNews } from './ownerNews'
import { readEvents } from '../database/eventsTable'
import { readLawsOrNone } from '../laws/lawBookFile'
import { runGit } from '../git/runGit'
import { answersToRecord } from '../events/ownerAnswers'
import { hasAnswerLine } from '../events/ownerAnswers'
import { toError } from '@bemoje/object/toError'

/** Tries before a message whose questions keep being settled by another write at the same time is given up. */
const MOST_TRIES = 3

/** Another write settled what the message answers while it was read. */
class AnswersChangedError extends Error {}

/**
 * Records what the message answers, checked again inside the write lock as the site's `answerQuestion` does: of two
 * answers at once, one is written and the other read anew, settled before. What to tell the lead, and whether it wrote.
 */
function recordAnswers(prompt: string, mainCheckout: string): { say: string; isWritten: boolean } {
  for (let tries = 1; ; tries++) {
    const answered = answersToRecord(prompt, readEvents(mainCheckout))
    if (answered.events.length === 0) {
      return { say: answered.say, isWritten: false }
    }
    const asRead = JSON.stringify(answered.events)
    try {
      appendEvents(mainCheckout, answered.events, {
        check: (held) => {
          if (JSON.stringify(answersToRecord(prompt, held).events) !== asRead) {
            throw new AnswersChangedError()
          }
        },
      })
      return { say: answered.say, isWritten: true }
    } catch (error) {
      if (!(error instanceof AnswersChangedError) || tries === MOST_TRIES) {
        throw toError(error)
      }
    }
  }
}

/** What the hook tells the session of a line of the owner's message that begins `Q<number>`: settled, and the status file written again. */
function recordAnswersAndRefreshStatus(prompt: string, mainCheckout: string, run: RunGit): string {
  const { say, isWritten } = recordAnswers(prompt, mainCheckout)
  if (isWritten) {
    try {
      pruneEventsAndWriteStatus(mainCheckout, { run, laws: readLawsOrNone(mainCheckout) })
    } catch {
      // Made again by the next command or hook
    }
  }
  return say
}

/**
 * The `UserPromptSubmit` hook, on every message of the owner (`prompt`). It tells the session what the owner did on
 * the site since the session was last told (./ownerNews.ts). A line of the message that begins `Q<number>`, then a
 * colon or a space, settles that question with the answer; a number nobody asked, or one settled before, is said and
 * not guessed at. It tells the lead which question was answered, and writes the status file again.
 */
export function onUserPromptSubmit(input: unknown, mainCheckout: string, run: RunGit = runGit): string {
  if (!isObject(input) || typeof input.prompt !== 'string') {
    return ''
  }
  const told =
    typeof input.session_id === 'string' && input.session_id
      ? takeOwnerNews(mainCheckout, input.session_id, () => {
          return readEvents(mainCheckout)
        })
      : ''
  const typed = hasAnswerLine(input.prompt) ? recordAnswersAndRefreshStatus(input.prompt, mainCheckout, run) : ''
  const say = [told, typed].filter(Boolean).join('\n')
  return say ? additionalContextOutput('UserPromptSubmit', say) : ''
}
