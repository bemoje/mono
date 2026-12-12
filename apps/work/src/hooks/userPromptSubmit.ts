import type { RunGit } from '../git/runGit'
import { additionalContext } from './hookAnswer'
import { appendEvents } from '../events/eventStore'
import { isObject } from './hookAnswer'
import { makeViews } from '../status/statusViews'
import { readEvents } from '../events/eventStore'
import { readLawsOrNone } from '../laws/lawBookFile'
import { runGit } from '../git/runGit'
import { settledBy } from '../events/workAnswers'

/**
 * The `UserPromptSubmit` hook: a line of the owner's message (`prompt`) that begins `Q<number>`, then a colon or a
 * space, settles that question with the answer; a number nobody asked, or one settled before, is said and not
 * guessed at. It tells the lead which question was answered, and makes the views again.
 */
export function userPromptSubmit(input: unknown, main: string, run: RunGit = runGit): string {
  if (!isObject(input) || typeof input.prompt !== 'string' || !/^\s*Q\d/im.test(input.prompt)) {
    return ''
  }
  const { events, say } = settledBy(input.prompt, readEvents(main))
  if (events.length > 0) {
    appendEvents(main, events)
    try {
      makeViews(main, { run, laws: readLawsOrNone(main) })
    } catch {
      // Made again by the next command or hook
    }
  }
  return say ? additionalContext('UserPromptSubmit', say) : ''
}
