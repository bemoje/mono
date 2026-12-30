import type { RepoState } from '@bemoje/devkit/src/lib/report/RepoState'
import type { RunGit } from '../git/runGit'
import { fingerprintIgnoredInputs } from '@bemoje/devkit/src/lib/report/fingerprintIgnoredInputs'
import { writeWorkingTree } from '../git/workingTree'

/** The state of the checkout now, as devkit writes it into a report. */
export function findRepoState(checkout: string, run: RunGit): RepoState {
  return {
    tree: writeWorkingTree(checkout, run),
    commit: run(['rev-parse', 'HEAD'], checkout).trim(),
    ignored: fingerprintIgnoredInputs(checkout),
  }
}
