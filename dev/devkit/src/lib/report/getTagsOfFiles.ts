import type { Tags } from '@bemoje/tags/Tags'
import { isTagged } from '@bemoje/tags/isTagged'
import upath from 'upath'

/** The tags of each file, asked of its path, so a file need not be there. */
export function getTagsOfFiles(tags: Tags, files: readonly string[]): Record<string, string[]> {
  return Object.fromEntries(
    files.map((file) => {
      const path = upath.normalize(file)
      return [
        path,
        tags.names.filter((name) => {
          return isTagged(tags, path, name)
        }),
      ]
    })
  )
}
