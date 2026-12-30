import { escapeOfPath } from './escapeOfPath'

/**
 * Directories as one part of a glob, each escaped (minimatch's `escape`, braces too) so that a character a glob reads as a
 * pattern (`[`, `(`, `{`) stands for itself: a brace of more than one, and one as it is, which minimatch does not take
 * as a brace. A `,` in a directory's name is not escaped by minimatch and would split it in a brace, so it is escaped
 * there, where a brace reads `\,` as the character.
 */
export function braceOfDirectories(dirs: readonly string[]): string {
  const escaped = dirs.map(escapeOfPath)
  return escaped.length === 1
    ? escaped[0]
    : `{${escaped
        .map((dir) => {
          return dir.replaceAll(',', '\\,')
        })
        .join(',')}}`
}
