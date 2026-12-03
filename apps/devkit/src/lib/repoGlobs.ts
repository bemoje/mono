import type { ConfigProblem } from '@bemoje/monorepo/ConfigProblem'
import type { RepoConfig } from '@bemoje/monorepo/defineRepoConfig'
import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import type { RepoToolFiles } from '@bemoje/monorepo/defineRepoConfig'
import type { Workspace } from '@bemoje/monorepo/Workspace'
import { WorkspaceEntryFile } from '@bemoje/monorepo/WorkspaceEntryFile'
import { getCoverageSummaryFilepath } from './getCoverageSummaryFilepath'
import { getLibWorkspaces } from '@bemoje/monorepo/getLibWorkspaces'
import { getReadmeFiles } from './getReadmeFiles'
import { getRepoConfigFiles } from '@bemoje/monorepo/getRepoConfigFiles'
import { getWorkspaceKind } from '@bemoje/monorepo/getWorkspaceKind'
import { getWorkspaceSrcDirpath } from '@bemoje/monorepo/getWorkspaceSrcDirpath'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { loadRepoConfig } from '@bemoje/monorepo/loadRepoConfig'
import { readIgnoreFileGlobs } from '@bemoje/monorepo/readIgnoreFileGlobs'
import { readTestReads } from './testReads'
import { testFileOf } from './testFileOf'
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
  /**
   * What each ignore file that a tool of repo.config.ts honours leaves out (`ignoredBy`), by the file's name, as globs
   * (its patterns, `readIgnoreFileGlobs`).
   */
  ignored: Record<string, string[]>
  /**
   * What git ignores, as globs that exclude: the patterns of the .gitignore of the root, the file that git reads by that
   * name (`RepoRootFile`), whether a tool honours it or not.
   */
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
  /** The source files of every lib and app: the TypeScript files of its src folder (`getWorkspaceSrcDirpath`). */
  sourceFiles: string[]
  /** The source files of every lib. */
  libSourceFiles: string[]
  /** The index of every lib and its test, which fix-index-ts writes (`WorkspaceEntryFile`). */
  libIndexFiles: string[]
  /** The READMEs of the repo: the root's and every workspace's (`getReadmeFiles`). */
  readmes: string[]
  /** The folder of the coverage report, as the `reportsDirectory` of the vitest config names it. */
  coverageReport: string
  /** Its summary, which the check of the coverage and the READMEs read. */
  coverageSummary: string
  /**
   * Files that a task writes and that are not in the repo before it runs: the coverage report, and the state of an
   * install. A glob of a task that names only such files may name no file of a fresh checkout.
   */
  createdByTasks: string[]
  /**
   * What devkit could not take of what it read (`ConfigProblem`), and left out: of repo.config.ts (`loadRepoConfig`),
   * of the ignore files (`readIgnoreFileGlobs`) and of the `@reads` lines of the tests (`readTestReads`). The command
   * prints them and goes on; `platform-check` fails on them.
   */
  problems: ConfigProblem[]
}

/** The source files of a src folder, from it: TypeScript, of any module kind. */
const SOURCE_FILES = '**/*.{ts,tsx,mts,cts}'

/** The globs of each root, made once in a process, which is one run. */
const loaded = new Map<string, RepoGlobs>()

/**
 * Makes the globs of the tasks of a root from what the repo says, once for a root: what `repoGlobsOf` gives after.
 *
 * @throws {Error} When the root has no repo.config.ts, with what it is for. Never for what the config says, which is
 * left out with a problem (`problems`).
 */
export async function loadRepoGlobs(root: string): Promise<RepoGlobs> {
  const done = loaded.get(root)
  if (done) {
    return done
  }
  const { config, problems } = await loadRepoConfig(root)
  const { tools } = config
  const configFiles = getRepoConfigFiles(root, config)
  // Each ignore file read once, also when more tools honour it: those the tools name, and what git ignores
  const honouredFiles = [...new Set([tools.eslint, tools.prettier, tools.knip].flatMap((tool) => tool.ignoredBy))]
  const ignoredByFile = Object.fromEntries(
    [...new Set([...honouredFiles, RepoRootFile.gitignore])].map((file) => {
      const read = readIgnoreFileGlobs(root, file)
      problems.push(...read.problems)
      return [file, read.globs]
    })
  )
  const ignored = Object.fromEntries(honouredFiles.map((file) => [file, ignoredByFile[file]]))
  const ignoredBy = (files: readonly string[]) => not([...new Set(files.flatMap((file) => ignoredByFile[file]))])
  // The config files of some keys, and what every tool depends on: the config of the repo and the versions installed
  const decidedBy = (keys: readonly string[], more: readonly string[] = []) => [
    ...new Set([
      ...keys.flatMap((key) => configFiles[key] ?? []),
      ...more,
      ...configFiles.repo,
      RepoRootFile.packageJson,
      RepoRootFile.lockfile,
    ]),
  ]
  // A test decides the result of no tool
  const notTests = not(tools.vitest.tests.include)
  const toolGlobs = ({ files, ignoredBy: honoured, configuredBy }: RepoToolFiles): ToolGlobs => ({
    files: [...files, ...ignoredBy(honoured)],
    config: [...decidedBy(configuredBy, honoured), ...notTests],
  })
  const gitIgnored = ignoredBy([RepoRootFile.gitignore])
  const testFiles = [...tools.vitest.tests.include, ...not(tools.vitest.tests.exclude)]
  const coverageSummary = upath.relative(root, getCoverageSummaryFilepath(root))
  const coverageReport = upath.dirname(coverageSummary)
  const packageJsons = configFiles.package
  const libs = getLibWorkspaces(root)
  const libDirpaths = libs.map((workspace) => `${workspace.relativePath}/`)
  const srcOf = (workspace: Workspace) => getWorkspaceSrcDirpath(workspace, 'root')
  const sourcesOf = (workspaces: Workspace[]) =>
    workspaces.map((workspace) => `${srcOf(workspace)}/${SOURCE_FILES}`)
  const testReads = await readTestReads(root, testFiles, notTests, gitIgnored)
  problems.push(...testReads.problems)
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
    testReads: testReads.testReads,
    notTests,
    packageJsons,
    libPackageJsons: packageJsons.filter((file) => libDirpaths.some((dirpath) => file.startsWith(dirpath))),
    sourceFiles: sourcesOf(getWorkspaces(root).filter((workspace) => getWorkspaceKind(workspace))),
    libSourceFiles: sourcesOf(libs),
    libIndexFiles: libs.flatMap((workspace) =>
      [WorkspaceEntryFile.lib, testFileOf(WorkspaceEntryFile.lib)].map((file) =>
        upath.join(srcOf(workspace), file)
      )
    ),
    readmes: getReadmeFiles(root),
    coverageReport,
    coverageSummary,
    createdByTasks: [`${coverageReport}/**`, coverageSummary, RepoRootFile.installState],
    problems,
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
