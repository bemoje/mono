import { BuiltPackageFile } from './BuiltPackageFile'
import { PACKAGE_MANAGER_LOCKFILES } from '@bemoje/run/PACKAGE_MANAGER_LOCKFILES'
import { RepoFolder } from './RepoFolder'

/**
 * The files of a repo root that devkit knows by a name the repo does not choose, as paths from the root: the name is
 * fixed by the tool that reads the file (npm and yarn the package.json, git the .gitignore, TypeScript the
 * tsconfig.json it reads by default, yarn its lock file and the state of an install) or by devkit itself
 * (repo.config.ts, the README that the task readme writes). Every other config file is the repo's to declare, in its
 * repo.config.ts (`RepoConfig`).
 */
export const RepoRootFile = {
  /** The root package.json, whose `workspaces` say where the workspaces are. */
  packageJson: BuiltPackageFile.packageJson,
  /** The README of the repo (the task `readme`). */
  readme: BuiltPackageFile.readme,
  /** The Prettier config that Prettier reads in the root by that name. */
  prettier: 'prettier.config.ts',
  /** The tsconfig.json that TypeScript reads in the root by default, with the `paths` of the workspaces. */
  tsconfig: 'tsconfig.json',
  /** The structure of the repo (`defineRepoConfig`). */
  repoConfig: 'repo.config.ts',
  /** What git ignores. */
  gitignore: '.gitignore',
  /** yarn's settings, which it reads in the root by that name. */
  yarnrc: '.yarnrc.yml',
  /** The versions installed, which decide the result of every tool. */
  lockfile: PACKAGE_MANAGER_LOCKFILES.yarn,
  /** What yarn writes when it has installed. */
  installState: `${RepoFolder.yarn}/install-state.gz`,
} as const
export type RepoRootFile = (typeof RepoRootFile)[keyof typeof RepoRootFile]
