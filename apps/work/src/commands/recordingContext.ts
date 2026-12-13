/** Where a command runs, and what every command ends with. */
import type { RunGit } from '../git/runGit'
import type { WorkEvent } from '../events/workEvent'
import { attentionLines } from '../status/attention'
import { findMainCheckout } from '../git/runGit'
import { pruneEventsAndWriteStatus } from '../status/statusFile'
import path from 'node:path'
import { readEvents } from '../database/eventsTable'
import { readLawBook } from '../laws/lawBookFile'
import { runGit } from '../git/runGit'

export type RecordingContext = {
  /** The main checkout: where the events and the status file are. */
  readonly mainCheckout: string
  readonly events: readonly WorkEvent[]
  /** Who records from here: the lead in the main checkout, an agent in a worktree of its own, the owner on the site. */
  readonly by: 'lead' | 'agent' | 'owner'
}

/** The context of a command run in `cwd`. */
export function recordingContextIn(cwd: string = process.cwd(), run: RunGit = runGit): RecordingContext {
  const mainCheckout = findMainCheckout(cwd, run)
  const here = run(['rev-parse', '--show-toplevel'], cwd).trim()
  const isMainCheckout = path.resolve(here).toLowerCase() === path.resolve(mainCheckout).toLowerCase()
  return { mainCheckout, events: readEvents(mainCheckout), by: isMainCheckout ? 'lead' : 'agent' }
}

/** What a command that records ends with: `refreshStatusForLead`, its lines printed to stderr. */
export function refreshStatusAndPrintAttention(mainCheckout: string): void {
  for (const line of refreshStatusForLead(mainCheckout)) {
    console.error(line)
  }
}

/**
 * The status file written again, and what needs the lead's attention as lines for stderr. A failure here does not
 * fail the command, whose own work is done: the next command writes the status file.
 */
function refreshStatusForLead(mainCheckout: string): string[] {
  try {
    const lines = attentionLines(
      pruneEventsAndWriteStatus(mainCheckout, { run: runGit, laws: readLawBook(mainCheckout).laws }).attention,
      'lead'
    )
    return lines.length > 0 ? ['Needs your attention (the lead):', ...lines] : []
  } catch (error) {
    return [`The views were not made again: ${error instanceof Error ? error.message : String(error)}`]
  }
}
