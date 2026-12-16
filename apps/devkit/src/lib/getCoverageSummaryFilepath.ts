import repo from '../../../../repo.config.ts'
import upath from 'upath'

/** The coverage-summary.json that a run with coverage writes, in `paths.coverage` of repo.config.ts. */
export function getCoverageSummaryFilepath(root: string): string {
  return upath.join(root, repo.paths.coverage, 'coverage-summary.json')
}
