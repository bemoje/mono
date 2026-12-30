import repo from '../../../../repo.config.ts'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { checkWorkspaceFiles } from '../repo/workspaces/checkWorkspaceFiles'
import { describeDependencyRangeChanges } from '../lib/dependencies/describeDependencyRangeChanges'
import { exitCodeOfRun } from '../repo/run/exitCodeOfRun'
import { getHeldRangeWarnings } from '../lib/dependencies/getHeldRangeWarnings'
import { getDependencyRanges } from '../lib/dependencies/getDependencyRanges'
import { runConstraints } from '../repo/packages/runConstraints'
import { runInstall } from '../repo/packages/runInstall'

/**
 * Brings every workspace to the range that the rules of the repo want (`yarn constraints --fix`), and says which
 * ranges it changed. After a change the install runs, so that the lock file and the installed packages follow, also when
 * a rule is left. Fails when a rule is broken that the fix cannot mend. A workspace that declares a held package past its
 * hold is a warning only: it changes no exit code.
 *
 * @throws If a package.json is a link that leads out of the repo, or behind one: yarn would write through it.
 */
export async function constraintsAction({ logger }: RunContextOf<DevkitCommands['constraints']>): Promise<void> {
  checkWorkspaceFiles([repo.workspace.packageJson])
  const before = getDependencyRanges()
  const result = await runConstraints({ fix: true, stdio: 'inherit', reject: false })
  if (!result) {
    logger.log('The package manager of the repo has no constraints to check.')
    return
  }
  const after = getDependencyRanges()
  const lines = describeDependencyRangeChanges(before, after)
  if (lines.length) {
    logger.log(`Constraints changed ${lines.length} ${lines.length === 1 ? 'package' : 'packages'}:`)
    lines.forEach((line) => {
      return logger.log(`  ${line}`)
    })
  }
  getHeldRangeWarnings(after).forEach((warning) => {
    return logger.warn(`warning: ${warning}`)
  })
  // Also when a rule is left: the manifests and the lock file never leave this
  // step apart
  const installed = lines.length ? exitCodeOfRun(await runInstall({ stdio: 'inherit', reject: false })) : 0
  process.exitCode = exitCodeOfRun(result) || installed
}
