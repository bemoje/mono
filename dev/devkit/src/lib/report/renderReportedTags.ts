import repo from '../../../../../repo.config.ts'
import type { ReportedTag } from './ReportedTag'
import type { ReportedTags } from './ReportedTags'
import { braceOfFolders } from '../../repo/config/braceOfFolders'
import { renderColumns } from './renderColumns'

// A tag with more globs is told by their number
const MAX_GLOBS_SHOWN = 8

/** The text of the tags: each with its number of files and its globs, and the placeholders. */
export function renderReportedTags({ tags, placeholders }: ReportedTags): string {
  const rows = (isProvided: boolean) => {
    const of = tags.filter((tag) => {
      return tag.isProvided === isProvided
    })
    return renderColumns(
      of.map((tag) => {
        return [tag.name, String(tag.files), shortGlobs(tag, placeholders), tag.what ?? '']
      }),
      { right: [1] }
    )
  }
  const folders = Object.entries(placeholders).map(([name, dirs]) => {
    return `<${name}> ${dirs.length}`
  })
  return [
    `Tags of ${repo.root.repoConfig}: the number of files of each, and its globs (\`report files <tag>\` lists the files)`,
    ...rows(false),
    'Tags that devkit provides',
    ...rows(true),
    `Folders a placeholder stands for (\`report workspaces\` lists them): ${folders.join(', ')}`,
  ].join('\n')
}

// The globs of a tag, a long list as its length, folders as their placeholder
function shortGlobs({ globs }: ReportedTag, placeholders: ReportedTags['placeholders']): string {
  if (globs.length > MAX_GLOBS_SHOWN) {
    return `${globs.length} globs (--json lists them)`
  }
  return globs
    .map((glob) => {
      const folders = Object.entries(placeholders).find(([, dirs]) => {
        return dirs.length > 0 && glob === `${braceOfFolders(dirs)}/**`
      })
      return folders ? `<${folders[0]}>/**` : glob
    })
    .join(' ')
}
