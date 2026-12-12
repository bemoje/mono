import { escape } from 'minimatch'

/**
 * A glob of a tag with each placeholder (`<lib>`) made one glob of its folders: `{libs/a,libs/b}/src/**`.
 *
 * @param onUnknown - Called with each placeholder, as written, that is not known.
 * @returns Undefined when a placeholder is not known or has no folder.
 */
export function expandTagGlob(
  glob: string,
  placeholders: Readonly<Record<string, readonly string[]>>,
  onUnknown: (written: string) => void = () => {}
): string | undefined {
  let isEmpty = false
  const expanded = glob.replaceAll(/<([^<>]*)>/g, (written, name: string) => {
    if (!Object.hasOwn(placeholders, name)) {
      onUnknown(written)
      isEmpty = true
      return written
    }
    isEmpty ||= placeholders[name].length === 0
    return braceOfFolders(placeholders[name])
  })
  return isEmpty ? undefined : expanded
}

/**
 * Folders as one part of a glob, each escaped (minimatch's `escape`, braces too) so that a character a glob reads as a
 * pattern (`[`, `(`, `{`) stands for itself: a brace of more than one, and one as it is, which minimatch does not take
 * as a brace. A `,` in a folder's name is not escaped by minimatch and would split it in a brace, so it is escaped
 * there, where a brace reads `\,` as the character.
 */
export function braceOfFolders(dirs: readonly string[]): string {
  const escaped = dirs.map(escapeOfPath)
  return escaped.length === 1
    ? escaped[0]
    : `{${escaped
        .map((dir) => {
          return dir.replaceAll(',', '\\,')
        })
        .join(',')}}`
}

/** A path as a glob that matches it alone. */
export function escapeOfPath(path: string): string {
  return escape(path, { magicalBraces: true })
}
