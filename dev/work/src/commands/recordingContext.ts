/** Where a command runs: the main checkout, its events, and who records. */
import type { RunGit } from '../git/runGit'
import type { WrittenEvent } from '../events/writtenEvent'
import { findMainCheckout } from '../git/mainCheckout'
import { isSamePath } from '../isSamePath'
import { readEvents } from '../database/eventsTable'
import { runGit } from '../git/runGit'

export type RecordingContext = {
  /** The main checkout: where the events and the status file are. */
  readonly mainCheckout: string
  readonly events: readonly WrittenEvent[]
  /**
   * Who records from here: the lead in the main checkout, an agent in a worktree of its own, the owner on the site, a
   * hook.
   */
  readonly by: WrittenEvent['by']
}

/** The context of a command run in `cwd`. */
export function recordingContextIn(cwd: string = process.cwd(), run: RunGit = runGit): RecordingContext {
  const mainCheckout = findMainCheckout(cwd, run)
  const here = run(['rev-parse', '--show-toplevel'], cwd).trim()
  const isMainCheckout = isSamePath(here, mainCheckout)
  return { mainCheckout, events: readEvents(mainCheckout), by: isMainCheckout ? 'lead' : 'agent' }
}
