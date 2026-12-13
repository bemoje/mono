import type { RunGit } from '../git/runGit'
import type { WorkEvent } from '../events/workEvents'
import { attentionLines } from '../status/statusAttention'
import { mainCheckout } from '../git/runGit'
import { makeViews } from '../status/statusViews'
/** Where a command runs, and what every command ends with. */
import path from 'node:path'
import { readEvents } from '../events/eventStore'
import { readLawBook } from '../laws/lawBookFile'
import { runGit } from '../git/runGit'

export type WorkContext = {
  /** The main checkout: where the events and the views are. */
  readonly main: string
  readonly events: readonly WorkEvent[]
  /** Who records from here: the lead in the main checkout, an agent in a worktree of its own, the owner on the site. */
  readonly by: 'lead' | 'agent' | 'owner'
}

/** The context of a command run in `cwd`. */
export function workContext(cwd: string = process.cwd(), run: RunGit = runGit): WorkContext {
  const main = mainCheckout(cwd, run)
  const here = run(['rev-parse', '--show-toplevel'], cwd).trim()
  const isMainCheckout = path.resolve(here).toLowerCase() === path.resolve(main).toLowerCase()
  return { main, events: readEvents(main), by: isMainCheckout ? 'lead' : 'agent' }
}

/** What a command that records ends with: `endWorkCommand`, its lines printed to stderr. */
export function printAttention(main: string): void {
  for (const line of endWorkCommand(main)) {
    console.error(line)
  }
}

/**
 * What every command but `watch` ends with: the views made again, and what needs the lead's attention as lines for
 * stderr. A failure here does not fail the command, whose own work is done: the next command makes the views.
 */
function endWorkCommand(main: string, run: RunGit = runGit): string[] {
  try {
    const lines = attentionLines(makeViews(main, { run, laws: readLawBook(main).laws }).attention, 'lead')
    return lines.length > 0 ? ['Needs your attention (the lead):', ...lines] : []
  } catch (error) {
    return [`The views were not made again: ${error instanceof Error ? error.message : String(error)}`]
  }
}
