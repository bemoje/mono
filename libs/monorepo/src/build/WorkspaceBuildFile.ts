import { BuiltPackageFile } from './BuiltPackageFile'
import { RepoRootFile } from '../repo/RepoRootFile'

/**
 * The files of a workspace's folder that the build of devkit reads by their name, besides src and package.json: the
 * README.md that is published with the build, the tsconfig.json that the build's own tsconfig extends, and the tsup
 * config that a lib is built with (an app is built with no tsup config file). They are the names the build looks for,
 * so they are the same in every repo it builds, whatever else the repo declares. `getChangesetStatus` counts a change
 * of one of them as unreleased.
 */
export type WorkspaceBuildFile = (typeof WorkspaceBuildFile)[keyof typeof WorkspaceBuildFile]
export const WorkspaceBuildFile = {
  readme: BuiltPackageFile.readme,
  tsconfig: RepoRootFile.tsconfig,
  tsupConfig: 'tsup.config.mjs',
} as const
