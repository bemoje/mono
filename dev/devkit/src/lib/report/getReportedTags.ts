import repo from '../../../../../repo.config.ts'
import { RepoProvidedTag } from '../../repo/config/RepoProvidedTag'
import type { ReportedTags } from './ReportedTags'
import { loadRepoGlobs } from '../../repo/config/loadRepoGlobs'
import { loadRepoIndex } from '../../repo/files/loadRepoIndex'

/** Every tag of a repo, those of its config first, then those devkit provides, and the placeholders. */
export async function getReportedTags(): Promise<ReportedTags> {
  const { tags } = await loadRepoGlobs()
  const { byTag } = await loadRepoIndex()
  const reported = (name: string, what: string | null, globs: string | readonly string[]) => {
    const files = byTag.get(name)?.size ?? 0
    return { name, what, globs: [globs].flat(), isProvided: what !== null, files }
  }
  return {
    tags: [
      ...Object.entries(repo.tags).map(([name, globs]) => {
        return reported(name, null, globs)
      }),
      ...Object.entries(RepoProvidedTag).map(([name, what]) => {
        // devkit makes each of its tags a list of globs
        return reported(name, what, tags.tags.definitions[name] as readonly string[])
      }),
    ],
    placeholders: tags.placeholders,
  }
}
