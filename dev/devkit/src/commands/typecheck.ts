import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { getDependencyGraphFull } from '../repo/graph/getDependencyGraphFull'
import { getImportsOutsideRepo } from '../repo/graph/getImportsOutsideRepo'
import { typecheckRepo } from '../lib/tools/typecheckRepo'

/**
 * `dk typecheck`: typechecks the repo, .vue files included, and fails on an import that leads to no file of the repo
 * (`getImportsOutsideRepo`), which the typechecker takes from the main checkout when it runs in a worktree inside it.
 *
 * @throws {CheckFailedError} Naming how many such imports there are, after it has printed each.
 */
export async function typecheckAction({ logger }: RunContextOf<DevkitCommands['typecheck']>): Promise<void> {
  await typecheckRepo()
  const outside = getImportsOutsideRepo(await getDependencyGraphFull({ includeExamples: true }))
  for (const { file, specifier } of outside) {
    logger.error(`${file}: ${specifier}`)
  }
  if (outside.length) {
    throw new CheckFailedError(`${outside.length} import(s) of what this checkout of the repo does not have`)
  }
}
