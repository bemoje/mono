/**
 * Writes the status file in the main checkout: `.work/status.md`, short enough to print at a session's start.
 */
import type { AttentionItem } from './attention'
import type { RunGit } from '../git/runGit'
import { STATE_FOLDER } from '../stateFolder'
import { askDueApprovals } from './approvalQuestions'
import { attentionOf } from './attention'
import { deleteEventsClosedLongAgo } from '../database/eventsTable'
import fs from 'node:fs'
import { gatherStatus } from './gatherStatus'
import { readLawBook } from '../laws/lawBookFile'
import path from 'node:path'
import { statusText } from './statusText'

/** The status file, from the root of the main checkout. */
export const STATUS_FILE = `${STATE_FOLDER}/status.md`

/** Writes `text` to `file` whole: a temporary name first, then put in place. */
function writeFileAtomically(file: string, text: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const temp = `${file}.${process.pid}.tmp`
  try {
    fs.writeFileSync(temp, text)
    fs.renameSync(temp, file)
  } finally {
    // Left only when the rename failed (on Windows, while another process has the file open): no stray behind
    fs.rmSync(temp, { force: true })
  }
}

/**
 * Brings the work up to date and writes it: drops the events that are long over, gathers what there is with the laws
 * of the book, asks the owner the approvals that are due (./approvalQuestions.ts), and writes `.work/status.md`, whole
 * or not at all. What needs attention is given back.
 *
 * @throws {Error} When the law book cannot be read (`readLawBook`), or the file cannot be written.
 */
export function refreshStatus(mainCheckout: string, run: RunGit): AttentionItem[] {
  const now = Date.now()
  const { laws } = readLawBook(mainCheckout)
  deleteEventsClosedLongAgo(mainCheckout, now)
  const gathered = gatherStatus(mainCheckout, { run, laws, now })
  const facts =
    askDueApprovals(mainCheckout, gathered) > 0 ? gatherStatus(mainCheckout, { run, laws, now }) : gathered
  writeFileAtomically(path.join(mainCheckout, STATUS_FILE), statusText(facts))
  return attentionOf(facts, now)
}
