import type { RunGit } from '../git/runGit'
import { STATUS_FILE } from '../status/statusFile'
import { appendEvents } from '../database/eventsTable'
import { approvalPromptLines } from '../commands/approvalPromptLines'
import { attentionLines } from '../status/attention'
import fs from 'node:fs'
import { refreshStatus } from '../status/statusFile'
import { markSessionToldUntilNow } from '../database/toldTable'
import path from 'node:path'
import { runGit } from '../git/runGit'
import { stringField } from './hookInput'

/** The most the hook prints: Claude Code cuts a hook's print at 10,000 characters. */
const HOOK_OUTPUT_MAX_CHARACTERS = 9000
/** Room kept for the line that says the status was cut. */
const CUT_NOTICE_ROOM = 100

/**
 * The `SessionStart` hook, for every kind of start (`source`: `startup`, `resume`, `clear`, `compact`): records
 * `session-started`, marks the session as told of the owner's doings up to now, writes the status file, and gives
 * `.work/status.md`, then what needs the lead's attention (with the owner reviews to ask), then where the laws are. Its plain output is added to the
 * session's context. Whatever goes wrong, it gives what it has.
 */
export async function onSessionStart(input: unknown, mainCheckout: string, run: RunGit = runGit): Promise<string> {
  const source = stringField(input, 'source')
  if (!source) {
    return ''
  }
  recordSessionStarted(mainCheckout, source)
  const sessionId = stringField(input, 'session_id')
  if (sessionId) {
    markSessionTold(mainCheckout, sessionId)
  }
  return statusWithFooter(mainCheckout, await writeStatusAndLeadAttention(mainCheckout, run))
}

function recordSessionStarted(mainCheckout: string, source: string): void {
  try {
    appendEvents(mainCheckout, [{ type: 'session-started', by: 'hook', how: source }])
  } catch {
    // Unrecorded: the session starts
  }
}

function markSessionTold(mainCheckout: string, sessionId: string): void {
  try {
    markSessionToldUntilNow(mainCheckout, sessionId)
  } catch {
    // Not marked: its first prompt marks it
  }
}

/** Writes the status file, and gives what needs the lead's attention; none when it cannot be written. */
async function writeStatusAndLeadAttention(mainCheckout: string, run: RunGit): Promise<string[]> {
  try {
    const attention = attentionLines(refreshStatus(mainCheckout, run), 'lead')
    const prompts = await approvalPromptLines(mainCheckout)
    return [
      ...attention,
      ...prompts.map((line) => {
        return `- ${line}`
      }),
    ]
  } catch {
    // The status file as it was last written
    return []
  }
}

/** The status file, cut to what the hook prints, then what needs the lead's attention and where the laws are. */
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
