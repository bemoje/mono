import repo from '../../../../../repo.config.ts'
import type { ConfigProblem } from './ConfigProblem'
import { getAppBundleExternals } from '../packages/getAppBundleExternals'
import { getCopiedNameProblems } from './getCopiedNameProblems'
import { getWorkspaceProblems } from '../workspaces/getWorkspaceProblems'
import { getWorkspaces } from '../workspaces/getWorkspaces'
import { loadRepoGlobs } from './loadRepoGlobs'
import { tagProblems } from '@bemoje/tags/tagProblems'

/**
 * Every problem in the config that devkit reads, which its commands leave out with a warning: what the commands read when
 * a run starts (`loadRepoGlobs`: the ignore files, the `@reads` lines of the tests), what TypeScript cannot check of the
 * tags (`tagProblems`: a cycle, a tag that says nothing), a name of repo.config.ts that a file which cannot import it
 * writes otherwise (`getCopiedNameProblems`), the workspaces as the root package.json lists them
 * (`getWorkspaceProblems`), the `devkit` field of every workspace (`Workspace.devkitSettings`), and the externals of
 * every app (`getAppBundleExternals`).
 */
export async function getConfigProblems(): Promise<ConfigProblem[]> {
  const { problems, tags } = await loadRepoGlobs()
  const workspaces = getWorkspaces()
  return [
    ...problems,
    ...tagProblems(tags.tags).map(({ tag, message }) => {
      return {
        file: repo.paths.repoConfig,
        key: `tags.${tag}`,
        message: `${repo.paths.repoConfig}: tags.${tag}: ${message}`,
      }
    }),
    ...getCopiedNameProblems(tags.tags),
    ...getWorkspaceProblems(),
    ...workspaces.flatMap((ws) => {
      return ws.devkitSettings.problems
    }),
    ...workspaces
      .filter((ws) => {
        return ws.kind === 'app'
      })
      .flatMap((ws) => {
        const { bundleDependencies, external } = ws.buildOptions.options
        return getAppBundleExternals({ workspace: ws, bundleDependencies, external }).problems
      }),
  ]
}
