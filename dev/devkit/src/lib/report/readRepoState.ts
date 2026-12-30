import repo from '../../../../../repo.config.ts'
import type { RepoState } from './RepoState'
import { fingerprintIgnoredInputs } from './fingerprintIgnoredInputs'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import { runTsFile } from '../work-app/runTsFile'

/**
 * The state of the checkout, the tree as the gates record it: the work app is asked for it.
 *
 * @throws If the work app cannot take the tree, saying why.
 */
export async function readRepoState(
  /** The root of the checkout. */
  root: string
): Promise<RepoState> {
  const { stdout, stderr } = await runTsFile(repo.root.workApp, ['gate-tree'], { cwd: root })
  const tree = String(stdout).trim()
  if (!tree) {
    throw new Error(`The tree of the checkout is not known, so no report is written.\n${String(stderr)}`)
  }
  const commit = runProgramSync('git', ['rev-parse', 'HEAD'], { cwd: root }).stdout
  return { tree, commit, ignored: fingerprintIgnoredInputs(root) }
}
