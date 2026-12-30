import repo from '../../../../../repo.config.ts'
import type { RepoReport } from './RepoReport'
import type { ReportedFiles } from './ReportedFiles'
import type { ReportedTests } from './ReportedTests'
import type { TagQuery } from '@bemoje/tags/TagQuery'
import type { TestGlobs } from '../../repo/config/TestGlobs'
import type { ToolGlobs } from '../../repo/config/ToolGlobs'
import { expandGlobs } from '../../repo/files/expandGlobs'
import { getReportedTags } from './getReportedTags'
import { getReportedWorkspaces } from './getReportedWorkspaces'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { loadRepoGlobs } from '../../repo/config/loadRepoGlobs'

/**
 * Makes the report of a repo: its tags and their files, the globs that devkit makes of its config, and the files they
 * name, found as a run of devkit finds them.
 */
export async function createRepoReport(): Promise<RepoReport> {
  const root = getRepoRootDirpath()
  const globs = await loadRepoGlobs()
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
