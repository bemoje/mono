import type { LintTimes } from './LintTimes'
import { filesTagged } from '@bemoje/tags/filesTagged'
import { getRepoTags } from '../../repo/config/getRepoTags'
import { indexTags } from '@bemoje/tags/indexTags'
import { listRepoFiles } from '../../repo/files/listRepoFiles'
import repo from '../../../../../repo.config.ts'
import { runLintWorker } from './runLintWorker'

/**
 * Lints every file the linter lints, with no cache and no fix, and gives the time ESLint itself measured for each
 * rule.
 */
export async function timeLintRules(): Promise<LintTimes> {
  return await runLintWorker(new URL('./lintTimesWorker.ts', import.meta.url), lintedFiles())
}

function lintedFiles(): string[] {
  const index = indexTags(getRepoTags(repo).tags, listRepoFiles())
  return filesTagged(index, ...repo.tools.eslint.files)
}
