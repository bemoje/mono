import repo from '../../../../../repo.config.ts'
import { RepoProvidedTag } from '@bemoje/monorepo/RepoProvidedTag'
import type { RepoReport } from './RepoReport'
import type { ReportedFiles } from './ReportedFiles'
import type { ReportedTests } from './ReportedTests'
import type { TagQuery } from '@bemoje/tags/TagQuery'
import type { TestGlobs } from '@bemoje/monorepo/TestGlobs'
import type { ToolGlobs } from '@bemoje/monorepo/ToolGlobs'
import { expandGlobs } from '@bemoje/tasks/expandGlobs'
import { getReportedTags } from './getReportedTags'
import { getReportedWorkspaces } from './getReportedWorkspaces'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { indexTags } from '@bemoje/tags/indexTags'
import { listRepoFiles } from '@bemoje/monorepo/listRepoFiles'
import { loadRepoGlobs } from '@bemoje/monorepo/loadRepoGlobs'
import { loadRepoIndex } from '@bemoje/monorepo/loadRepoIndex'
import { untaggedFiles } from '@bemoje/tags/untaggedFiles'

/**
 * Makes the report of a repo: its tags and their files (`loadRepoIndex`), the globs of `loadRepoGlobs`, and the files
 * they name, found as a run of devkit finds them (`expandGlobs`).
 */
export async function createRepoReport(): Promise<RepoReport> {
  const root = getRepoRootDirpath()
  const globs = await loadRepoGlobs()
  const index = await loadRepoIndex()
  const filesOf = async (of: ToolGlobs, query: readonly TagQuery[]): Promise<ReportedFiles> => {
    return { query, globs: of, files: await expandGlobs(of.files, { root }) }
  }
  const testsOf = async (of: TestGlobs, query: readonly TagQuery[]): Promise<ReportedTests> => {
    return { ...(await filesOf(of, query)), globs: of, config: await expandGlobs(of.config, { root }) }
  }
  const tags = await getReportedTags()
  return {
    root,
    tags,
    // Whether git holds a file is a question of its list: the files it holds, tagged
    untagged: untaggedFiles(indexTags(index.tags, listRepoFiles({ isHeld: true })), Object.keys(RepoProvidedTag)),
    placeholders: globs.tags.placeholders,
    workspaces: getReportedWorkspaces(),
    testReads: globs.testReads,
    tools: {
      eslint: await filesOf(globs.eslint, repo.tools.eslint.files),
      prettier: await filesOf(globs.prettier, repo.tools.prettier.files),
      tests: await testsOf(globs.tests, repo.tools.vitest.tests),
    },
    problems: globs.problems,
  }
}
