import repo from '../../../../repo.config.ts'
import type { ConfigProblem } from '@bemoje/monorepo/ConfigProblem'
import type { RepoProvidedTag } from '@bemoje/monorepo/RepoProvidedTag'
import type { RepoTags } from '@bemoje/monorepo/RepoTags'
import type { RepoToolFiles } from '@bemoje/monorepo/RepoToolFiles'
import type { TagQuery } from '@bemoje/tags/TagQuery'
import { filesTagged } from '@bemoje/tags/filesTagged'
import { formatTagQuery } from '@bemoje/tags/formatTagQuery'
import { getRepoTags } from '@bemoje/monorepo/getRepoTags'
import { globsOf as globsOfQuery } from '@bemoje/tags/globsOf'
import { indexTags } from '@bemoje/tags/indexTags'
import { listRepoFiles } from '@bemoje/monorepo/listRepoFiles'
import { readTestReads } from './testReads'
import { tagsReachedBy } from '@bemoje/tags/tagsReachedBy'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'

/** The files a tool works on, and the files that decide its result: globs from the root. */
export interface ToolGlobs {
  files: string[]
  config: string[]
}

/** A tag of repo.config.ts, or one that devkit provides. */
type RepoTag = keyof typeof repo.tags | RepoProvidedTag

/**
 * The globs that the commands of devkit share, all from the root, made when a run starts: the files of each tool as the
 * tags of repo.config.ts select them (`globsOf`), with what decides every result added: the lock file (the versions
 * installed decide every tool's result), the files that a tag devkit provides is read from (.gitignore for `ignored`),
 * and the files that each test declares it reads.
 */
export interface RepoGlobs {
  /** Its tags, and those devkit provides (`getRepoTags`). */
  tags: RepoTags
  /**
   * The globs of a query of the tags, as one list: those it takes, and those it leaves out with a `!` in front. Where
   * the query has no globs (`globsOf` of `@bemoje/tags`), the files it selects when the run starts, each by its path
   * (`listRepoFiles`), with a problem: a file that the run writes is not among them.
   */
  globsOf: (...query: TagQuery<RepoTag>[]) => string[]
  /** What git ignores, as globs that exclude: the tag `ignored`, the patterns of the .gitignore of the root. */
  gitIgnored: string[]
  /** The files ESLint lints; its own cache decides which it does. */
  eslint: Pick<ToolGlobs, 'files'>
  prettier: ToolGlobs
  /**
   * The test files, and what decides the result of every test beside them and what they import. What a single test
   * reads while it runs is declared in the test (`testReads`), so that a change there runs that test and not all.
   */
  tests: ToolGlobs
  /** The tests that declare files they read without importing them, with the globs of those (`readTestReads`). */
  testReads: Record<string, string[]>
  /**
   * What devkit could not take of what it read (`ConfigProblem`), and left out: of the tags (`getRepoTags`: a
   * placeholder that is not known, a pattern of .gitignore), of a query that has no globs, and of the `@reads` lines of
   * the tests (`readTestReads`). The command prints them and goes on; `platform-check` fails on them.
   */
  problems: ConfigProblem[]
}

/** The globs of each repo root, made once in a process, which is one run. */
const loaded = new Map<string, RepoGlobs>()

/**
 * Makes the globs of the commands of the repo from what it says, once for its root: what `repoGlobsOf` gives after. Git
 * is not asked, unless a query has no globs.
 */
export async function loadRepoGlobs(): Promise<RepoGlobs> {
  const root = getRepoRootDirpath()
  const done = loaded.get(root)
  if (done) {
    return done
  }
  const tags = getRepoTags(repo)
  const problems = [...tags.problems]
  const { tools } = repo

  // The files of the repo, tagged: only for a query that has no globs, the first time one is asked. Such a list is the
  // files when the run starts: a file that is written later is not in it, so it is a problem, which a tag that says
  // the files with globs takes away.
  let index: ReturnType<typeof indexTags> | undefined
  const globsOf = (...query: TagQuery<RepoTag>[]): string[] => {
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
        file: repo.paths.repoConfig,
        key,
        message: `${repo.paths.repoConfig}: devkit asks the files of ${formatTagQuery(query)} as globs, and there are none (${globs.reason}). It takes the files as they are when the run starts. Declare a tag that says them with globs.`,
      })
    }
    index ??= indexTags(tags.tags, listRepoFiles())
    return filesTagged(index, ...query)
  }
  // The files of the tags devkit provides that a query reaches: they decide what it selects
  const readFromOf = (query: readonly TagQuery<RepoTag>[]) => {
    return tagsReachedBy(tags.tags, ...query).flatMap((name) => {
      return tags.readFrom[name] ?? []
    })
  }
  // The config files of some tags, the files those a query reaches are read from, and what every tool depends on: the
  // config of the repo and the versions installed
  const decidedBy = (
    configuredBy: readonly RepoTag[],
    query: readonly TagQuery<RepoTag>[],
    more: readonly string[] = []
  ) => {
    return [
      ...new Set([
        ...(configuredBy.length ? globsOf({ or: configuredBy }) : []),
        ...readFromOf(query),
        ...more,
        repo.paths.repoConfig,
        repo.paths.packageJson,
        repo.paths.lockfile,
      ]),
    ]
  }
  // A test decides the result of no tool
  const notTests = not(
    globsOf('test').filter((glob) => {
      return !glob.startsWith('!')
    })
  )
  const prettierGlobs = ({ files, configuredBy }: RepoToolFiles<RepoTag>): ToolGlobs => {
    return {
      files: globsOf(...files),
      config: [...decidedBy(configuredBy, files), ...notTests],
    }
  }
  const gitIgnored = not(globsOf('ignored'))
  const testFiles = globsOf(...tools.vitest.tests)
  const testReads = await readTestReads(testFiles, notTests, gitIgnored)
  problems.push(...testReads.problems)
  const globs: RepoGlobs = {
    tags,
    globsOf,
    gitIgnored,
    eslint: { files: globsOf(...tools.eslint.files) },
    prettier: prettierGlobs(tools.prettier),
    tests: {
      files: testFiles,
      config: decidedBy(tools.vitest.configuredBy, [...tools.vitest.tests, ...tools.vitest.coverage]),
    },
    testReads: testReads.testReads,
    problems,
  }
  loaded.set(root, globs)
  return globs
}

/**
 * The globs of the commands of the repo, made when the run started (`loadRepoGlobs`).
 *
 * @throws {Error} When they were not made for the root of the repo.
 */
export function repoGlobsOf(): RepoGlobs {
  const root = getRepoRootDirpath()
  const globs = loaded.get(root)
  if (!globs) {
    throw new Error(
      `The globs of the commands of ${root} are made when a run starts (loadRepoGlobs), and were not.`
    )
  }
  return globs
}

/** Globs that exclude what the given globs name. */
function not(globs: readonly string[]): string[] {
  return globs.map((glob) => {
    return `!${glob}`
  })
}
