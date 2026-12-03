import { REPO_GLOBS } from './repoGlobs'

/** The package.json of the root and of every workspace: what a test reads that lists the workspaces of the repo. */
const WORKSPACES = REPO_GLOBS.packageJsons

/** Every file of the repo that git does not ignore. */
const THE_REPO = ['**/*', ...REPO_GLOBS.gitIgnored]

/**
 * Left out of a glob of source files: an edge from a test to another test would carry on to every file that one reads,
 * as an import does, while a test that reads a file reads its text alone.
 */
const NO_TESTS = '!**/*.test.ts'

/**
 * The tests that read files of the repo while they run, without importing them: by a function that reads the repo
 * the test runs in (`getWorkspaces()`), by a path from the repo root, or by a child process run on the repo. The import
 * graph cannot see such a read, so each is declared here: the test file, and globs from the root of the files it
 * reads. `createImportGraph` adds an edge from the test to each file the globs name, so that a change in one of them
 * runs that test, and no other.
 *
 * A test of this kind that is not here is not run when the file it reads changes. Found by searching the tests for
 * calls that default to the repo of the current working directory, for paths built from the repo root or from
 * `import.meta.dirname`, and for child processes; the test of this list fails when a file or glob here names nothing.
 */
export const TEST_READS: Readonly<Record<string, readonly string[]>> = {
  // devkit
  'apps/devkit/src/commands/create_workspace.test.ts': ['prettier.config.ts'],
  'apps/devkit/src/commands/missing_coverage_files.test.ts': ['vitest.config.ts'],
  'apps/devkit/src/core/config/config.test.ts': [
    'devkit.config.json',
    'devkit.config.schema.json',
    'package.json',
  ],
  'apps/devkit/src/core/constants/paths.test.ts': ['package.json'],
  'apps/devkit/src/core/templates/lib/files.test.ts': [
    'devkit.config.json',
    'tsup.config.base.mjs',
    'package.json',
  ],
  'apps/devkit/src/lib/enterRepoRoot.test.ts': ['package.json'],
  // The tasks of the gates against the repo as it is: their globs, a plan of each gate, and what git ignores
  'apps/devkit/src/lib/gateTasks.test.ts': THE_REPO,
  // Each file and glob of this list
  'apps/devkit/src/lib/testReads.test.ts': THE_REPO,
  // The files that the build commands load, which it follows from their source
  'apps/devkit/src/lib/getBuildSharedInputs.test.ts': [
    'apps/devkit/src/**/*.ts',
    'libs/*/src/**/*.ts',
    NO_TESTS,
    ...WORKSPACES,
  ],
  'apps/devkit/src/lib/getCoverageSummaryFilepath.test.ts': ['vitest.config.ts'],
  // The package.json of an installed package, which yarn.lock stands for
  'apps/devkit/src/lib/getInstalledPackageDescription.test.ts': ['yarn.lock'],
  // The template, the README of each lib and the TSDoc of every lib, and the installed packages
  'apps/devkit/src/lib/renderReadme.test.ts': [
    'docs/readmeTemplate.md',
    'libs/*/README.md',
    'libs/*/src/**/*.ts',
    NO_TESTS,
    'yarn.lock',
    ...WORKSPACES,
  ],
  // The imports of a file of devkit into the libs, by the exports of their package.json
  'apps/devkit/src/lib/withTaskCode.test.ts': WORKSPACES,

  // libs/monorepo: functions that default to the repo of the current working directory
  'libs/monorepo/src/deps/createDependencyGraph.test.ts': WORKSPACES,
  'libs/monorepo/src/methods/getAllWorkspacePackageJsonPaths.test.ts': WORKSPACES,
  'libs/monorepo/src/methods/getAllWorkspacePackageJsons.test.ts': WORKSPACES,
  'libs/monorepo/src/methods/getAllWorkspacePackageNames.test.ts': WORKSPACES,
  'libs/monorepo/src/methods/getAllWorkspacePaths.test.ts': WORKSPACES,
  'libs/monorepo/src/methods/getRootPackageJson.test.ts': ['package.json'],
  'libs/monorepo/src/util/getRepoRootDirpath.test.ts': ['package.json', 'libs/monorepo/package.json'],
  'libs/monorepo/src/workspace/getLibDirnames.test.ts': ['package.json', 'libs/*/package.json'],
  'libs/monorepo/src/workspace/getLibWorkspaces.test.ts': WORKSPACES,
  // TypeScript reads the exports of every lib
  'libs/monorepo/src/workspace/getLibsExports.test.ts': ['libs/*/src/**/*.ts', NO_TESTS, ...WORKSPACES],
  'libs/monorepo/src/workspace/getWorkspaceExports.test.ts': [
    'libs/monorepo/src/**/*.ts',
    NO_TESTS,
    ...WORKSPACES,
  ],
  'libs/monorepo/src/workspace/getWorkspaces.test.ts': WORKSPACES,
}
