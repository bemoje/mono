import type { ConfigProblem } from '@bemoje/monorepo/ConfigProblem'
import { LIB_INDEX_TEST_FILE } from './LIB_INDEX_TEST_FILE'
import type { RepoConfig } from '@bemoje/monorepo/RepoConfig'
import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import type { RepoTags } from '@bemoje/monorepo/RepoTags'
import type { RepoToolFiles } from '@bemoje/monorepo/RepoToolFiles'
import { TS_EXTENSIONS } from '@bemoje/monorepo/TS_EXTENSIONS'
import type { TagQuery } from '@bemoje/tags/TagQuery'
import { WorkspaceEntryFile } from '@bemoje/monorepo/WorkspaceEntryFile'
import { braceOfExtnames } from '@bemoje/monorepo/braceOfExtnames'
import { filesTagged } from '@bemoje/tags/filesTagged'
import { formatTagQuery } from '@bemoje/tags/formatTagQuery'
import { getCoverageSummaryFilepath } from './getCoverageSummaryFilepath'
import { getLibWorkspaces } from '@bemoje/monorepo/getLibWorkspaces'
import { getReadmeFiles } from './getReadmeFiles'
import { getRepoTags } from '@bemoje/monorepo/getRepoTags'
import { globsOf as globsOfQuery } from '@bemoje/tags/globsOf'
import { indexTags } from '@bemoje/tags/indexTags'
import { listRepoFiles } from '@bemoje/monorepo/listRepoFiles'
import { loadRepoConfig } from '@bemoje/monorepo/loadRepoConfig'
import { readTestReads } from './testReads'
import { tagsReachedBy } from '@bemoje/tags/tagsReachedBy'
import { testFileOf } from './testFileOf'
import type ts from 'typescript'
import upath from 'upath'

/** The files a tool works on, and the files that decide its result: globs from the root. */
export interface ToolGlobs {
  files: string[]
  config: string[]
}

/**
 * The globs that the tasks of devkit share, all from the root, made when a run starts: the files of each tool as the
 * tags of the repo.config.ts of the repo select them (`globsOf`), with what is true of any repo devkit serves added:
 * the lock file (the versions installed decide every tool's result), the files that a tag devkit provides is read from
 * (.gitignore for `ignored`), what tsc takes in by default, where vitest's config writes the coverage report, and the
 * files that each test declares it reads.
 */
export interface RepoGlobs {
  /** The repo.config.ts of the root (`defineRepoConfig`). */
  config: RepoConfig
  /** Its tags, and those devkit provides (`getRepoTags`). */
  tags: RepoTags
  /**
   * The globs of a query of the tags, as one list: those it takes, and those it leaves out with a `!` in front. Where
   * the query has no globs (`globsOf` of `@bemoje/tags`), the files it selects when the run starts, each by its path
   * (`listRepoFiles`), with a problem: a file that a task of the run writes is not among them.
   */
  globsOf: (...query: TagQuery[]) => string[]
  /** Every config file of the repo, as globs: the tag `config`, without what .gitignore leaves out. */
  configFiles: string[]
  /** What git ignores, as globs that exclude: the tag `ignored`, the patterns of the .gitignore of the root. */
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
  /** What a run with coverage counts (`tools.vitest.coverage`). */
  coverage: string[]
  /** The tests that declare files they read without importing them, with the globs of those (`readTestReads`). */
  testReads: Record<string, string[]>
  /** Globs that exclude the test files: the tag `test`. */
  notTests: string[]
  /** The package.json of the root and of every workspace: the tag `package`. */
  packageJsons: string[]
  /** The package.json of every lib: the tag libPackage. */
  libPackageJsons: string[]
  /** The source files of every lib and app: the tag `sourceTs`. */
  sourceFiles: string[]
  /** The source files of every lib: the tag `libSourceTs`. */
  libSourceFiles: string[]
  /**
   * The index of every lib and its test in src/tests/, which the task index-ts writes (`WorkspaceEntryFile`,
   * `LIB_INDEX_TEST_FILE`), and the test where it was before, beside the index, which it removes.
   */
  libIndexFiles: string[]
  /**
   * The files of every lib that the task index-ts reads, as one glob a lib: every TypeScript file of src/ (`createLibIndexFiles`):
   * those directly in src/ and in src/types/ are the exports of the lib, and each of the others is checked to export its
   * own name only.
   */
  libExportFiles: string[]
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
   * of its tags (`getRepoTags`: a placeholder that is not known, a pattern of .gitignore) and of the `@reads` lines of
   * the tests (`readTestReads`). The command prints them and goes on; `platform-check` fails on them.
   */
  problems: ConfigProblem[]
}

/** The globs of each root, made once in a process, which is one run. */
const loaded = new Map<string, RepoGlobs>()

/**
 * Makes the globs of the tasks of a root from what the repo says, once for a root: what `repoGlobsOf` gives after. Git
 * is not asked, unless a query has no globs.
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
  const tags = getRepoTags(root, config)
  problems.push(...tags.problems)
  const { tools } = config

  // The files of the repo, tagged: only for a query that has no globs, the first time one is asked. Such a list is the
  // files when the run starts: a file that a task writes later is not in it, so it is a problem, which a tag that says
  // the files with globs takes away.
  let index: ReturnType<typeof indexTags> | undefined
  const globsOf = (...query: TagQuery[]): string[] => {
    // A tag that devkit asks of and the repo does not declare selects nothing: a task would have no files
    for (const name of namesIn(query).filter((one) => {
      return !tags.tags.names.includes(one)
    })) {
      const key = `tags.${name}`
      if (
        !problems.some((one) => {
          return one.key === key
        })
      ) {
        problems.push({
          file: RepoRootFile.repoConfig,
          key,
          message: `${RepoRootFile.repoConfig}: devkit asks the files of the tag ${name}, which it does not declare: they are none.`,
        })
      }
    }
    const globs = globsOfQuery(tags.tags, ...query)
    if (globs.ok) {
      return [...globs.include, ...not(globs.exclude)]
    }
    const key = `tags: ${formatTagQuery(query)}`
    if (
      !problems.some((one) => {
        return one.key === key
      })
    ) {
      problems.push({
        file: RepoRootFile.repoConfig,
        key,
        message: `${RepoRootFile.repoConfig}: devkit asks the files of ${formatTagQuery(query)} as globs, and there are none (${globs.reason}). It takes the files as they are when the run starts. Declare a tag that says them with globs.`,
      })
    }
    index ??= indexTags(tags.tags, listRepoFiles(root))
    return filesTagged(index, ...query)
  }
  // The files of the tags devkit provides that a query reaches: they decide what it selects
  const readFromOf = (query: readonly TagQuery[]) => {
    return tagsReachedBy(tags.tags, ...query).flatMap((name) => {
      return tags.readFrom[name] ?? []
    })
  }
  // The config files of some tags, the files those a query reaches are read from, and what every tool depends on: the
  // config of the repo and the versions installed
  const decidedBy = (
    configuredBy: readonly string[],
    query: readonly TagQuery[],
    more: readonly string[] = []
  ) => {
    return [
      ...new Set([
        ...(configuredBy.length ? globsOf({ or: configuredBy }) : []),
        ...readFromOf(query),
        ...more,
        RepoRootFile.repoConfig,
        RepoRootFile.packageJson,
        RepoRootFile.lockfile,
      ]),
    ]
  }
  // A test decides the result of no tool
  const notTests = not(
    globsOf('test').filter((glob) => {
      return !glob.startsWith('!')
    })
  )
  const toolGlobs = ({ files, configuredBy }: RepoToolFiles): ToolGlobs => {
    return {
      files: globsOf(...files),
      config: [...decidedBy(configuredBy, files), ...notTests],
    }
  }
  const gitIgnored = not(globsOf('ignored'))
  const testFiles = globsOf(...tools.vitest.tests)
  const coverageSummary = upath.relative(root, getCoverageSummaryFilepath(root))
  const coverageReport = upath.dirname(coverageSummary)
  const libs = getLibWorkspaces(root)
  const testReads = await readTestReads(root, testFiles, notTests, gitIgnored)
  problems.push(...testReads.problems)
  // Loaded here, when a run starts: it is slow to load, and devkit loads this file for every task command
  const typescript = (await import('typescript')).default
  const globs: RepoGlobs = {
    config,
    tags,
    globsOf,
    configFiles: globsOf('config', '!ignored'),
    gitIgnored,
    eslint: toolGlobs(tools.eslint),
    prettier: toolGlobs(tools.prettier),
    knip: toolGlobs(tools.knip),
    typescript: {
      files: tools.typescript.projects.flatMap((project) => {
        return projectFiles(root, project, typescript, tools.typescript.checker === 'vue-tsc')
      }),
      config: decidedBy(tools.typescript.configuredBy, [], tools.typescript.projects),
    },
    tests: {
      files: testFiles,
      config: decidedBy(tools.vitest.configuredBy, [...tools.vitest.tests, ...tools.vitest.coverage]),
    },
    coverage: globsOf(...tools.vitest.coverage),
    testReads: testReads.testReads,
    notTests,
    packageJsons: globsOf('package'),
    libPackageJsons: globsOf('libPackage'),
    sourceFiles: globsOf('sourceTs'),
    libSourceFiles: globsOf('libSourceTs'),
    // One glob for each lib, which names a file of it, the index, also where the others are not there yet or no more
    libIndexFiles: libs.map((workspace) => {
      const files = [WorkspaceEntryFile.lib, LIB_INDEX_TEST_FILE, testFileOf(WorkspaceEntryFile.lib)]
      return `${workspace.srcDir}/{${files.join(',')}}`
    }),
    libExportFiles: libs.map((workspace) => {
      return `${workspace.srcDir}/**/*.ts`
    }),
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

/** The names of the tags a query names. */
function namesIn(query: readonly TagQuery[]): string[] {
  return query.flatMap((arg) => {
    return typeof arg === 'string' ? [arg.replace(/^!/, '')] : namesIn('or' in arg ? arg.or : arg.and)
  })
}

/** Globs that exclude what the given globs name. */
function not(globs: readonly string[]): string[] {
  return globs.map((glob) => {
    return `!${glob}`
  })
}

/**
 * What tsc takes in for a project, read as TypeScript reads a tsconfig file (with comments): its `include`, or without
 * one TypeScript's default, whose `**` enters no folder and takes no file whose name begins with a dot; without its
 * `exclude`. An `include` or `exclude` that it only inherits by `extends` is not looked at. The `.vue` files too, where
 * vue-tsc is the checker: it takes them in by default.
 */
function projectFiles(root: string, project: string, typescript: typeof ts, withVue: boolean): string[] {
  const { config } = typescript.readConfigFile(upath.join(root, project), typescript.sys.readFile)
  const { include, exclude } = (config ?? {}) as { include?: string[]; exclude?: string[] }
  const extnames = withVue ? [...TS_EXTENSIONS, '.vue'] : TS_EXTENSIONS
  return [...(include ?? [`**/*.${braceOfExtnames(extnames)}`, '!**/.*', '!**/.*/**']), ...not(exclude ?? [])]
}
