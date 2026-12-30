import repo from '../../../../../repo.config.ts'
import type { RepoGlobs } from '../../repo/config/RepoGlobs'
import type { RepoTag } from '../../repo/config/RepoTag'
import type { ReportedSelection } from './ReportedSelection'
import type { ReportedTools } from './ReportedTools'
import type { TagQuery } from '@bemoje/tags/TagQuery'
import { expandGlobs } from '../../repo/files/expandGlobs'
import { formatTagQuery } from '@bemoje/tags/formatTagQuery'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { loadRepoGlobs } from '../../repo/config/loadRepoGlobs'
import { map } from '@bemoje/iter/map'

/** The tools of a repo with the number of files each works on, found as a run of devkit finds them. */
export async function getReportedTools(): Promise<ReportedTools> {
  const globs = await loadRepoGlobs()
  const root = getRepoRootDirpath()
  const { eslint, prettier, typescript, vitest } = repo.tools
  const select = async (
    query: readonly TagQuery<RepoTag>[],
    files: readonly string[]
  ): Promise<ReportedSelection> => {
    return { query: formatTagQuery(query), files: (await expandGlobs(files, { root })).length }
  }
  return {
    eslint: await select(eslint.files, globs.eslint.files),
    prettier: await select(prettier.files, globs.prettier.files),
    typescript: { projects: typescript.projects },
    vitest: {
      ...(await select(vitest.files, globs.tests.files)),
      configuredBy: vitest.configuredBy,
      config: await expandGlobs(globs.tests.config, { root }),
      testReads: declaredReads(globs),
    },
    coverage: await select(vitest.coverage, globs.globsOf(...vitest.coverage)),
  }
}

// Without the exclusions that devkit adds to what each test declares
function declaredReads({ testReads, gitIgnored, globsOf }: RepoGlobs): Record<string, string[]> {
  const added = new Set([
    ...gitIgnored,
    ...globsOf('test').map((glob) => {
      return `!${glob}`
    }),
  ])
  return map(testReads, (globs) => {
    return globs.filter((glob) => {
      return !added.has(glob)
    })
  })
}
