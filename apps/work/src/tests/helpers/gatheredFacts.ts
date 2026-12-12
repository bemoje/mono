import { LAW_BOOK } from '../../repo/lawBook'
import type { LoggedCommit } from './gitLogOf'
import type { NewWorkEvent } from '../../events/workEvents'
import type { RunGit } from '../../git/runGit'
import type { StatusFacts } from '../../status/statusGather'
import type { WorkEvent } from '../../events/workEvents'
import { appendEvents } from '../../events/eventStore'
import { gatherStatus } from '../../status/statusGather'
import { gitLogOf } from './gitLogOf'

/** A git that says what a test gives it: the commits for `log`, the origin for `remote`, and nothing else. */
export function gitThatSays(commits: readonly LoggedCommit[] = [], origin = 'https://github.com/o/r.git'): RunGit {
  return (args) => {
    if (args.includes('log')) {
      return gitLogOf(commits)
    }
    return args[0] === 'remote' ? `${origin}\n` : ''
  }
}

/** Writes each batch of events at its time into the main checkout `main`, as the commands do. The events as written. */
export function writeEvents(
  main: string,
  batches: readonly { at: string; events: readonly NewWorkEvent[] }[]
): WorkEvent[] {
  return batches.flatMap(({ at, events }) => {
    return appendEvents(main, events, { now: Date.parse(at) })
  })
}

/** What the gathering makes of the main checkout `main` at `now` (ISO), with the laws of this repository. */
export function gatheredFacts(main: string, now: string, commits: readonly LoggedCommit[] = []): StatusFacts {
  return gatherStatus(main, { run: gitThatSays(commits), laws: LAW_BOOK.laws, now: new Date(now) })
}
