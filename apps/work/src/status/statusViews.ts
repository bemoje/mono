import type { AttentionItem } from './statusAttention'
import type { Law } from '../laws/Law'
import type { RunGit } from '../git/runGit'
import type { StatusFacts } from './statusGather'
import { WORK_DIR } from '../pieces/workNames'
import { attentionOf } from './statusAttention'
import { dropClosedLongAgo } from '../events/eventStore'
/**
 * Makes the text view in the main checkout (README, "The two views"): `.work/status.md`, short enough to print at a
 * session's start. The other view, the site, asks for its rows when it shows them (../server).
 */
import fs from 'node:fs'
import { gatherStatus } from './statusGather'
import path from 'node:path'
import { statusText } from './statusText'

/** The text view, in the main checkout. */
export const STATUS_TEXT = `${WORK_DIR}/status.md`

/** Writes `text` to `file` whole: a temporary name first, then put in place. */
function writeWhole(file: string, text: string): void {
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
export function makeViews(
  main: string,
  how: { readonly run: RunGit; readonly laws: readonly Law[]; readonly now?: Date }
): { facts: StatusFacts; attention: AttentionItem[] } {
  const now = how.now ?? new Date()
  dropClosedLongAgo(main, now.getTime())
  const facts = gatherStatus(main, { run: how.run, laws: how.laws, now })
  writeWhole(path.join(main, STATUS_TEXT), statusText(facts))
  return { facts, attention: attentionOf(facts, now) }
}
