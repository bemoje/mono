import type { RunGit } from '../git/runGit'
import { additionalContext } from './hookAnswer'
import { appendEvents } from '../events/eventStore'
import { isObject } from '@bemoje/is/isObject'
import { makeViews } from '../status/statusViews'
import { ownerOnSite } from './ownerOnSite'
import { readEvents } from '../events/eventStore'
import { readLawsOrNone } from '../laws/lawBookFile'
import { runGit } from '../git/runGit'
import { settledBy } from '../events/workAnswers'

/** What the hook tells the session of a line of the owner's message that begins `Q<number>`: settled, and the views made again. */
function settledByTyping(prompt: string, main: string, run: RunGit): string {
  const { events, say } = settledBy(prompt, readEvents(main))
  if (events.length > 0) {
    appendEvents(main, events)
    try {
      makeViews(main, { run, laws: readLawsOrNone(main) })
    } catch {
      // Made again by the next command or hook
    }
  }
  return say
}

/**
 * The `UserPromptSubmit` hook, on every message of the owner (`prompt`). It tells the session what the owner did on
 * the site since the session was last told (./ownerOnSite.ts). A line of the message that begins `Q<number>`, then a
 * colon or a space, settles that question with the answer; a number nobody asked, or one settled before, is said and
 * not guessed at. It tells the lead which question was answered, and makes the views again.
 */
export function userPromptSubmit(input: unknown, main: string, run: RunGit = runGit): string {
  if (!isObject(input) || typeof input.prompt !== 'string') {
    return ''
  }
  const told =
    typeof input.session_id === 'string' && input.session_id
      ? ownerOnSite(main, input.session_id, () => {
          return readEvents(main)
        })
      : ''
  const typed = /^\s*Q\d/im.test(input.prompt) ? settledByTyping(input.prompt, main, run) : ''
  const say = [told, typed].filter(Boolean).join('\n')
  return say ? additionalContext('UserPromptSubmit', say) : ''
}
