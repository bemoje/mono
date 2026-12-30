import repo from '../../../../../repo.config.ts'
import { RepoProvidedTag } from '../../repo/config/RepoProvidedTag'
import type { ReportedTag } from './ReportedTag'
import { formatTagDefinition } from '@bemoje/tags/formatTagDefinition'
import { loadRepoGlobs } from '../../repo/config/loadRepoGlobs'
import { loadRepoIndex } from '../../repo/files/loadRepoIndex'

/**
 * Every tag of a repo, those of its config first, then those devkit provides, each with its globs as written (or as
 * devkit made them) and the files of the repo that have it.
 */
export async function getReportedTags(): Promise<ReportedTag[]> {
  const { tags } = await loadRepoGlobs()
  const { byTag } = await loadRepoIndex()
  const filesOf = (name: string) => {
    return [...(byTag.get(name) ?? [])]
  }
  return [
    ...Object.entries(repo.tags).map(([name, globs]): ReportedTag => {
      return {
        name,
        what: null,
        definition: formatTagDefinition(globs),
        isProvided: false,
        files: filesOf(name),
      }
    }),
    ...Object.entries(RepoProvidedTag).map(([name, what]): ReportedTag => {
      return {
        name,
        what,
        definition: formatTagDefinition(tags.tags.definitions[name]),
        isProvided: true,
        files: filesOf(name),
      }
    }),
  ]
}
