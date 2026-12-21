import type { ChangesetStatus } from './types/ChangesetStatus'
import { getBuildCommandFiles } from './internal/getBuildCommandFiles'
import { getBuildRootConfigs } from './internal/getBuildRootConfigs'
import { getChangesetStatus } from './getChangesetStatus'

/**
 * The status of the changesets of the repo (`getChangesetStatus`), where what every build reads is the build code of
 * devkit and the configs the builds read.
 */
export function getRepoChangesetStatus(): ChangesetStatus {
  return getChangesetStatus({
    sharedBuildFiles: [...getBuildCommandFiles(), ...getBuildRootConfigs()],
  })
}
