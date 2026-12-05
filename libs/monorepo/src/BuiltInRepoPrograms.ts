import type { RepoProgram } from './types/RepoProgram'

/**
 * The programs that the commands of devkit start, each with how it is started where the `programs` of the repo's
 * repo.config.ts do not say (`RepoProgram`, `runRepoProgram`): what a repo with no such section gets.
 */
export const BuiltInRepoPrograms = {
  /** The client of the npm registry: what is published (`npm view`), and publishing. */
  npm: { run: 'program' },
  /** Formats files (the task readme, a new lib). */
  prettier: { run: 'bin' },
  /** Builds a lib. */
  tsup: { run: 'bin' },
  /** The changesets CLI (`dk changeset`, publish). */
  changeset: { run: 'bin', package: '@changesets/cli' },
  /** Checks the package of a build, as npm packs it. */
  publint: { run: 'package' },
  /** Checks the types of the package of a lib's build. */
  attw: { run: 'package', package: '@arethetypeswrong/cli' },
  /** Opens a file in the editor (`dk config`), given the file last. */
  editor: { run: 'program', command: 'code' },
} as const satisfies Record<string, RepoProgram>
