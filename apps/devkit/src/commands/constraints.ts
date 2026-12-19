import type { DependencyRange } from '@bemoje/monorepo/DependencyRange'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { exitCodeOfRun } from '../lib/exitCodeOfRun'
import { getHeldRangeWarnings } from '@bemoje/monorepo/getHeldRangeWarnings'
import { getDependencyRanges } from '@bemoje/monorepo/getDependencyRanges'
import { runConstraints } from '@bemoje/monorepo/runConstraints'
import { runInstall } from '@bemoje/monorepo/runInstall'

/**
 * Brings every workspace to the range that the rules of the repo want (`yarn constraints --fix`), and says which
 * ranges it changed. After a change the install runs, so that the lock file and the installed packages follow, also when a
 * rule is left. Fails when a rule is broken that the fix cannot mend. A workspace that declares a held package past its
 * hold (`getHeldRangeWarnings`) is a warning only: it changes no exit code.
 */
export async function constraintsAction({ logger }: RunContextOf<DevkitCommands['constraints']>): Promise<void> {
  const before = getDependencyRanges()
  const result = await runConstraints({ fix: true, stdio: 'inherit', reject: false })
  if (!result) {
    logger.log('The package manager of the repo has no constraints to check.')
    return
  }
  const after = getDependencyRanges()
  const lines = describeChanges(before, after)
  if (lines.length) {
    logger.log(`Constraints changed ${lines.length} ${lines.length === 1 ? 'package' : 'packages'}:`)
    lines.forEach((line) => {
      return logger.log(`  ${line}`)
    })
  }
  getHeldRangeWarnings(after).forEach((warning) => {
    return logger.warn(`warning: ${warning}`)
  })
  // Also when a rule is left: the manifests and the lock file never leave this step apart
  const installed = lines.length ? exitCodeOfRun(await install()) : 0
  process.exitCode = exitCodeOfRun(result) || installed
}

async function install() {
  return await runInstall({ stdio: 'inherit', reject: false })
}

const keyOf = ({ workspace, field, name }: DependencyRange) => {
  return `${workspace} ${field} ${name}`
}

/** One line a package that has a new range: `name -> range: workspace (old range), ...`. */
function describeChanges(before: readonly DependencyRange[], after: readonly DependencyRange[]): string[] {
  const rangeBefore = new Map(
    before.map((dependency) => {
      return [keyOf(dependency), dependency.range]
    })
  )
  const byPackage = new Map<string, string[]>()
  for (const dependency of after) {
    const old = rangeBefore.get(keyOf(dependency))
    if (old !== undefined && old !== dependency.range) {
      const head = `${dependency.name} -> ${dependency.range}`
      byPackage.set(head, [...(byPackage.get(head) ?? []), `${dependency.workspace} (${old})`])
    }
  }
  return [...byPackage].map(([head, workspaces]) => {
    return `${head}: ${workspaces.join(', ')}`
  })
}
