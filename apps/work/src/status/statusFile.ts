/**
 * Writes the status file in the main checkout: `.work/status.md`, short enough to print at a session's start.
 */
import type { AttentionItem } from './attention'
import type { Law } from '../laws/lawBook'
import type { RunGit } from '../git/runGit'
import type { StatusFacts } from './gatherStatus'
import { WORK_FOLDER } from '../workFolder'
import { attentionOf } from './attention'
import { deleteEventsClosedLongAgo } from '../database/eventsTable'
import fs from 'node:fs'
import { gatherStatus } from './gatherStatus'
import path from 'node:path'
import { statusText } from './statusText'

/** The status file, from the root of the main checkout. */
export const STATUS_FILE = `${WORK_FOLDER}/status.md`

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
 * Drops the events that are long over, gathers what there is, and writes `.work/status.md`, whole or not at all.
 * What was gathered, and what needs attention, are given back.
 */
export function pruneEventsAndWriteStatus(
  mainCheckout: string,
  how: { readonly run: RunGit; readonly laws: readonly Law[]; readonly now?: number }
): { facts: StatusFacts; attention: AttentionItem[] } {
  const now = how.now ?? Date.now()
  deleteEventsClosedLongAgo(mainCheckout, now)
  const facts = gatherStatus(mainCheckout, { run: how.run, laws: how.laws, now })
  writeFileAtomically(path.join(mainCheckout, STATUS_FILE), statusText(facts))
  return { facts, attention: attentionOf(facts, now) }
}
