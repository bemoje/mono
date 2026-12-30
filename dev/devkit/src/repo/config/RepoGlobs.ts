import type { ConfigProblem } from './ConfigProblem'
import type { RepoTag } from './RepoTag'
import type { RepoTags } from './RepoTags'
import type { TagQuery } from '@bemoje/tags/TagQuery'
import type { TestGlobs } from './TestGlobs'
import type { ToolGlobs } from './ToolGlobs'

/**
 * The globs that the commands of devkit share, all from the root, made when a run starts: the files of each tool as the
 * tags of the repo config select them, with what decides the result of every test added: the repo config, the
 * root package.json and the lock file (the versions installed), the files that a tag devkit provides is read from
 * (.gitignore for what it leaves out), and the files that each test declares it reads.
 */
export interface RepoGlobs {
  /** Its tags, and those devkit provides. */
  tags: RepoTags
  /**
   * The globs of a query of the tags, as one list: those it takes, and those it leaves out with a `!` in front. Where
   * the query has no globs, the files it selects when the run starts, each by its path, with a problem: a file that
   * the run writes is not among them.
   */
  globsOf: (...query: TagQuery<RepoTag>[]) => string[]
  /** What git ignores, as globs that exclude: the patterns of the .gitignore of the root. */
  gitIgnored: string[]
  /** The files ESLint lints; the stamps of the lint command decide which it does. */
  eslint: ToolGlobs
  /** The files Prettier formats; its own cache decides which it does. */
  prettier: ToolGlobs
  /**
   * The test files, and what decides the result of every test beside them and what they import. What a single test
   * reads while it runs is declared in the test, so that a change there runs that test and not all.
   */
  tests: TestGlobs
  /** The tests that declare files they read without importing them, with the globs of those. */
  testReads: Record<string, string[]>
  /**
   * What devkit could not take of what it read, and left out: of the tags (a
   * placeholder that is not known, a pattern of .gitignore), of a query that has no globs, and of the `@reads` lines of
   * the tests. The command prints them and goes on; the platform check fails on them.
   */
  problems: ConfigProblem[]
}
