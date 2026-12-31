import { bestEffort } from '../bestEffort'
import type { RunGit } from '../git/runGit'
import { STATUS_FILE } from '../stateDirectory'
import { appendEvents } from '../database/eventsTable'
import { approvalPromptLines } from '../commands/approvalPromptLines'
import { attentionLines } from '../status/attention'
import fs from 'node:fs'
import { refreshStatus } from '../status/statusFile'
import { markSessionToldUntilNow } from '../database/toldTable'
import path from 'node:path'
import { runGit } from '../git/runGit'
import { stringField } from './hookInput'

// Claude Code cuts a hook's print at 10,000 characters, so it prints less
const HOOK_OUTPUT_MAX_CHARACTERS = 9000
// Room kept for the line that says the status was cut
const CUT_NOTICE_ROOM = 100

/**
 * The hook at the start of a session, of every kind of start: records that a session started, marks the session as told
 * of the owner's doings up to now, writes the status file, and gives it, then what needs the lead's attention (with the
 * owner reviews to ask), then where the laws are. Its plain output is added to the session's context. Whatever goes
 * wrong, it gives what it has.
 */
export function onSessionStart(input: unknown, mainCheckout: string, run: RunGit = runGit): string {
  const source = stringField(input, 'source')
  if (!source) {
    return ''
  }
  const sessionId = stringField(input, 'session_id')
  recordSessionStarted(mainCheckout, source, sessionId)
  if (sessionId) {
    markSessionTold(mainCheckout, sessionId)
  }
  return statusWithFooter(mainCheckout, writeStatusAndLeadAttention(mainCheckout, run))
}

function recordSessionStarted(mainCheckout: string, how: string, session: string | undefined): void {
  bestEffort('Recording the start of the session', () => {
    return appendEvents(mainCheckout, [
      { type: 'session-started', by: 'hook', how, ...(session ? { session } : {}) },
    ])
  })
}

function markSessionTold(mainCheckout: string, sessionId: string): void {
  bestEffort('Marking the session as told', () => {
    return markSessionToldUntilNow(mainCheckout, sessionId)
  })
}

// None when the status file cannot be written: it is as it was last written
function writeStatusAndLeadAttention(mainCheckout: string, run: RunGit): string[] {
  const lines = bestEffort('Writing the status', () => {
    const attention = attentionLines(refreshStatus(mainCheckout, run), 'lead')
    const prompts = approvalPromptLines(mainCheckout)
    return [
      ...attention,
      ...prompts.map((line) => {
        return `- ${line}`
      }),
    ]
  })
  return lines ?? []
}

function statusWithFooter(mainCheckout: string, attention: readonly string[]): string {
  const file = path.join(mainCheckout, STATUS_FILE)
  const status = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').trim() : ''
  const footer = [
    ...(attention.length > 0 ? ['', 'Needs your attention (the lead):', ...attention] : []),
    '',
    'The laws are in CLAUDE.md; use one only as LAW-1 says.',
  ].join('\n')
  const room = HOOK_OUTPUT_MAX_CHARACTERS - footer.length - CUT_NOTICE_ROOM
  const shown =
    status.length > room
      ? `${status.slice(0, status.lastIndexOf('\n', room))}\n(cut here: the rest is in ${STATUS_FILE} and on the site: yarn work serve)`
      : status
  return `${shown}\n${footer}\n`
}
