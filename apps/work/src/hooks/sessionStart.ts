import type { RunGit } from '../git/runGit'
import { STATUS_FILE } from '../status/statusFile'
import { appendEvents } from '../database/eventsTable'
import { attentionLines } from '../status/attention'
import fs from 'node:fs'
import { isObject } from '@bemoje/is/isObject'
import { pruneEventsAndWriteStatus } from '../status/statusFile'
import { markSessionToldUntilNow } from '../database/toldTable'
import path from 'node:path'
import { readLawsOrNone } from '../laws/lawBookFile'
import { runGit } from '../git/runGit'

/** The most the hook prints: Claude Code cuts a hook's print at 10,000 characters. */
const HOOK_OUTPUT_MAX_CHARACTERS = 9000
/** Room kept for the line that says the status was cut. */
const CUT_NOTICE_ROOM = 100

/**
 * The `SessionStart` hook, for every kind of start (`source`: `startup`, `resume`, `clear`, `compact`): records
 * `session-started`, marks the session as told of the owner's doings up to now, writes the status file, and gives
 * `.work/status.md`, then what needs the lead's attention, then where
 * the laws are. Its plain output is added to the session's context. Whatever goes wrong, it gives what it has.
 */
export function onSessionStart(input: unknown, mainCheckout: string, run: RunGit = runGit): string {
  if (!isObject(input) || typeof input.source !== 'string' || !input.source) {
    return ''
  }
  try {
    appendEvents(mainCheckout, [{ type: 'session-started', by: 'hook', how: input.source }])
  } catch {
    // Unrecorded: the session starts
  }
  try {
    if (typeof input.session_id === 'string' && input.session_id) {
      markSessionToldUntilNow(mainCheckout, input.session_id)
    }
  } catch {
    // Not marked: its first prompt marks it
  }
  let attention: string[] = []
  try {
    attention = attentionLines(
      pruneEventsAndWriteStatus(mainCheckout, { run, laws: readLawsOrNone(mainCheckout) }).attention,
      'lead'
    )
  } catch {
    // The status file as it was last written
  }
  const file = path.join(mainCheckout, STATUS_FILE)
  const status = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim() : ''
  const tail = [
    ...(attention.length > 0 ? ['', 'Needs your attention (the lead):', ...attention] : []),
    '',
    'The laws are in CLAUDE.md; use one only as LAW-1 says.',
  ].join('\n')
  const room = HOOK_OUTPUT_MAX_CHARACTERS - tail.length - CUT_NOTICE_ROOM
  const shown =
    status.length > room
      ? `${status.slice(0, status.lastIndexOf('\n', room))}\n(cut here: the rest is in ${STATUS_FILE} and on the site: yarn work serve)`
      : status
  return `${shown}\n${tail}\n`
}
