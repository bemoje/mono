import type { IgnoreFileKey } from '@bemoje/monorepo/defineRepoConfig'
import type { RepoConfig } from '@bemoje/monorepo/defineRepoConfig'
import type { RepoToolFiles } from '@bemoje/monorepo/defineRepoConfig'
import { getCoverageSummaryFilepath } from './getCoverageSummaryFilepath'
import { getLibWorkspaces } from '@bemoje/monorepo/getLibWorkspaces'
import { getRepoConfigFiles } from '@bemoje/monorepo/getRepoConfigFiles'
import { loadRepoConfig } from '@bemoje/monorepo/loadRepoConfig'
import { readIgnoreFileGlobs } from '@bemoje/monorepo/readIgnoreFileGlobs'
import { readTestReads } from './testReads'
import ts from 'typescript'
import upath from 'upath'

/** The files a tool works on, and the files that decide its result: globs from the root. */
export interface ToolGlobs {
  files: string[]
  config: string[]
}

/**
 * The globs that the tasks of devkit share, all from the root, made when a run starts: the files of each tool as the
 * repo.config.ts of the repo declares them, its config files as paths (`getRepoConfigFiles`), with what is true of any
 * repo devkit serves added: the lock file (the versions installed decide every tool's result), the patterns of the
 * ignore files, what tsc takes in by default, where vitest's config writes the coverage report, and the files that
 * each test declares it reads.
 */
export interface RepoGlobs {
  /** The repo.config.ts of the root (`defineRepoConfig`). */
  config: RepoConfig
  /** Every config file of the repo by what it configures, as paths from the root (`getRepoConfigFiles`). */
  configFiles: Record<string, string[]>
  /** What each ignore file of repo.config.ts leaves out, as globs (its patterns, `readIgnoreFileGlobs`). */
  ignored: Record<IgnoreFileKey, string[]>
  /** What git ignores, as globs that exclude (`ignored.git`). */
  gitIgnored: string[]
  eslint: ToolGlobs
  prettier: ToolGlobs
  knip: ToolGlobs
  /** What tsc takes in for each project of repo.config.ts, and what decides its result. */
  typescript: ToolGlobs
  /**
   * The test files, and what decides the result of every test beside them and what they import. What a single test
   * reads while it runs is declared in the test (`testReads`), so that a change there runs that test and not all.
   */
  tests: ToolGlobs
  /** The tests that declare files they read without importing them, with the globs of those (`readTestReads`). */
  testReads: Record<string, string[]>
  /** Globs that exclude the test files: the `tests` of vitest in repo.config.ts, which say what a test is. */
  notTests: string[]
  /** The package.json of the root and of every workspace: the `package` config files. */
  packageJsons: string[]
  /** The package.json of every lib. */
  libPackageJsons: string[]
  /** The folder of the coverage report, as the `reportsDirectory` of the vitest config names it. */
  coverageReport: string
  /** Its summary, which the check of the coverage and the READMEs read. */
  coverageSummary: string
  /**
   * Files that a task writes and that are not in the repo before it runs: the coverage report, and the state of an
   * install. A glob of a task that names only such files may name no file of a fresh checkout.
   */
  createdByTasks: string[]
}

/** The lock file of the package manager: the versions installed decide the result of every tool. */
const LOCKFILE = 'yarn.lock'

/** The globs of each root, made once in a process, which is one run. */
const loaded = new Map<string, RepoGlobs>()

/**
 * Makes the globs of the tasks of a root from what the repo says, once for a root: what `repoGlobsOf` gives after.
 *
 * @throws {Error} When the root has no repo.config.ts, with what it is for.
 */
export async function loadRepoGlobs(root: string): Promise<RepoGlobs> {
  const done = loaded.get(root)
  if (done) {
    return done
  }
  const config = await loadRepoConfig(root)
  const { tools, ignoreFiles } = config
  const configFiles = getRepoConfigFiles(root, config)
  const ignored = Object.fromEntries(
    Object.entries(ignoreFiles).map(([key, file]) => [key, readIgnoreFileGlobs(upath.join(root, file))])
  ) as Record<IgnoreFileKey, string[]>
  const ignoredBy = (keys: readonly IgnoreFileKey[]) => not([...new Set(keys.flatMap((key) => ignored[key]))])
  // The config files of some keys, and what every tool depends on: the config of the repo and the versions installed
  const decidedBy = (keys: readonly string[], more: readonly string[] = []) => [
    ...new Set([
      ...keys.flatMap((key) => configFiles[key] ?? []),
      ...more,
      ...configFiles.repo,
      'package.json',
      LOCKFILE,
    ]),
  ]
  // A test decides the result of no tool
  const notTests = not(tools.vitest.tests.include)
  const toolGlobs = ({
    files,
    ignoredBy: ignoreKeys,
    configuredBy,
    dependsOn = [],
  }: RepoToolFiles): ToolGlobs => ({
    files: [...files, ...ignoredBy(ignoreKeys)],
    config: [
      ...decidedBy(configuredBy, [...ignoreKeys.map((key) => ignoreFiles[key]), ...dependsOn]),
      ...notTests,
    ],
  })
  const gitIgnored = ignoredBy(['git'])
  const testFiles = [...tools.vitest.tests.include, ...not(tools.vitest.tests.exclude)]
  const coverageSummary = upath.relative(root, getCoverageSummaryFilepath(root))
  const coverageReport = upath.dirname(coverageSummary)
  const packageJsons = configFiles.package
  const libDirpaths = getLibWorkspaces(root).map((workspace) => `${workspace.relativePath}/`)
  const globs: RepoGlobs = {
    config,
    configFiles,
    ignored,
    gitIgnored,
    eslint: toolGlobs(tools.eslint),
    prettier: toolGlobs(tools.prettier),
    knip: toolGlobs(tools.knip),
    typescript: {
      files: tools.typescript.projects.flatMap((project) => projectFiles(root, project)),
      config: decidedBy(tools.typescript.configuredBy, tools.typescript.projects),
    },
    tests: {
      files: testFiles,
      config: decidedBy(tools.vitest.configuredBy),
    },
    testReads: await readTestReads(root, testFiles, notTests, gitIgnored),
    notTests,
    packageJsons,
    libPackageJsons: packageJsons.filter((file) => libDirpaths.some((dirpath) => file.startsWith(dirpath))),
    coverageReport,
    coverageSummary,
    createdByTasks: [`${coverageReport}/**`, coverageSummary, '.yarn/install-state.gz'],
  }
  loaded.set(root, globs)
  return globs
}

/**
 * The globs of the tasks of a root, made when the run started (`loadRepoGlobs`).
 *
 * @throws {Error} When they were not made for the root.
 */
export function repoGlobsOf(root: string): RepoGlobs {
  const globs = loaded.get(root)
  if (!globs) {
    throw new Error(`The globs of the tasks of ${root} are made when a run starts (loadRepoGlobs), and were not.`)
  }
  return globs
}

/** Globs that exclude what the given globs name. */
function not(globs: readonly string[]): string[] {
  return globs.map((glob) => `!${glob}`)
}

/**
 * What tsc takes in for a project, read as TypeScript reads a tsconfig file (with comments): its `include`, or without
 * one TypeScript's default, whose `**` enters no folder and takes no file whose name begins with a dot; without its
 * `exclude`. An `include` or `exclude` that it only inherits by `extends` is not looked at.
 */
function projectFiles(root: string, project: string): string[] {
  const { config } = ts.readConfigFile(upath.join(root, project), ts.sys.readFile)
  const { include, exclude } = (config ?? {}) as { include?: string[]; exclude?: string[] }
  return [...(include ?? ['**/*.{ts,tsx,mts,cts}', '!**/.*', '!**/.*/**']), ...not(exclude ?? [])]
}
