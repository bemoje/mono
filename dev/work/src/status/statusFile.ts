import type { AttentionItem } from './attention'
import type { RunGit } from '../git/runGit'
import { STATE_DIRECTORY } from '../stateDirectory'
import { askDueApprovals } from './approvalQuestions'
import { attentionOf } from './attention'
import { deleteEventsClosedLongAgo } from '../database/eventsTable'
import fs from 'node:fs'
import { gatherStatus } from './gatherStatus'
import { readLawBook } from '../laws/lawBookFile'
import { resolveRemovable } from '@bemoje/devkit/src/repo/files/resolveRemovable'
import { resolveWritable } from '@bemoje/devkit/src/repo/files/resolveWritable'
import { statusText } from './statusText'

/** The status file, from the root of the main checkout: short enough to print at a session's start. */
export const STATUS_FILE = `${STATE_DIRECTORY}/status.md`

// Written whole: under a temporary name first, then put in place
function writeStatusFile(mainCheckout: string, text: string): void {
  const file = resolveRemovable(mainCheckout, STATUS_FILE)
  const temp = resolveRemovable(mainCheckout, `${STATUS_FILE}.${process.pid}.tmp`)
  fs.mkdirSync(resolveWritable(mainCheckout, STATE_DIRECTORY), { recursive: true })
  try {
    fs.writeFileSync(temp, text)
    fs.renameSync(temp, file)
  } finally {
    // Left only when the rename failed (on Windows, while another process has
    // the file open): no stray behind
    fs.rmSync(temp, { force: true })
  }
}

/**
 * Brings the work up to date and writes it: drops the events that are long over,
 * gathers what there is with the laws of the book, asks the owner the approvals
 * that are due, and writes the status file, whole or not at all. What needs
 * attention is given back.
 *
 * @throws When the law book cannot be read, or the file cannot be written.
 */
export function refreshStatus(mainCheckout: string, run: RunGit): AttentionItem[] {
  const now = Date.now()
  const { laws } = readLawBook(mainCheckout)
  deleteEventsClosedLongAgo(mainCheckout, now)
  const gathered = gatherStatus(mainCheckout, { run, laws, now })
  const facts =
    askDueApprovals(mainCheckout, gathered) > 0 ? gatherStatus(mainCheckout, { run, laws, now }) : gathered
  writeStatusFile(mainCheckout, statusText(facts))
  return attentionOf(facts, now)
}
