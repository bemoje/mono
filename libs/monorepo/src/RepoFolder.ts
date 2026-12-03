/**
 * The folders of a repo root that devkit knows by name, as paths from the root: where the finished builds and the
 * coverage report go (`getWorkspaceDistDirpath`), the caches of the tools and of the tasks, where packages are
 * installed (in the root and in a workspace), yarn's own folder, and the changesets.
 */
export type RepoFolder = (typeof RepoFolder)[keyof typeof RepoFolder]
export const RepoFolder = {
  dist: '.dist',
  cache: '.cache',
  nodeModules: 'node_modules',
  yarn: '.yarn',
  changesets: '.changeset',
} as const
