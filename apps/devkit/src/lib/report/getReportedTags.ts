import repo from '../../../../../repo.config.ts'
import { RepoProvidedTag } from '../../repo/config/RepoProvidedTag'
import type { ReportedTag } from './ReportedTag'
import type { TagDefinition } from '@bemoje/tags/TagDefinition'
import { formatTagDefinition } from '@bemoje/tags/formatTagDefinition'
import { loadRepoGlobs } from '../../repo/config/loadRepoGlobs'
import { loadRepoIndex } from '../../repo/files/loadRepoIndex'

/**
 * Every tag of a repo, those of its repo.config.ts first, then those devkit provides, each with what it means, its
 * definition as written (or where devkit reads it from) and the files of the repo that have it (`loadRepoIndex`).
 */
export async function getReportedTags(): Promise<ReportedTag[]> {
  const { tags } = await loadRepoGlobs()
  const index = await loadRepoIndex()
  const readFromOf = (name: string) => {
    const from = tags.readFrom[name] ?? []
    return from.length > 3 ? [from[0], 'the package.json of each workspace'] : [...from]
  }
  return index.tags.names.map((name): ReportedTag => {
    const isProvided = Object.hasOwn(RepoProvidedTag, name)
    // One of devkit by the globs it made, one of repo.config.ts as written, with its placeholders
    const definition: TagDefinition = isProvided
      ? tags.tags.definitions[name]
      : repo.tags[name as keyof typeof repo.tags]
    const isLong = typeof definition === 'object' && !Array.isArray(definition)
    return {
      name,
      what: isProvided
        ? RepoProvidedTag[name as RepoProvidedTag]
        : (isLong && (definition as { what?: string }).what) || null,
      definition: formatTagDefinition(definition),
      isProvided,
      readFrom: isProvided ? readFromOf(name) : [],
      files: [...(index.byTag.get(name) ?? [])],
    }
  })
}
