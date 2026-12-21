import repo from '../../../repo.config.ts'
import { getBuildCommandFiles } from './internal/getBuildCommandFiles'
import { getBuildRootConfigs } from './internal/getBuildRootConfigs'

/**
 * What every build reads besides the workspace and the workspaces it depends on, as paths from the repo root: the
 * files of the build code (`getBuildCommandFiles`), the config files of the builds (`getBuildRootConfigs`), and what
 * decides which version of a package is installed.
 */
export function getBuildSharedInputs(): string[] {
  return [
    ...getBuildCommandFiles(),
    ...getBuildRootConfigs(),
    repo.paths.packageJson,
    repo.paths.lockfile,
    repo.paths.yarnrc,
  ]
}
