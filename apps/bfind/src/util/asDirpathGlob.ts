import { withGroupsMasked } from './withGroupsMasked'

// This matches the `(` of a plain group. It does not match the `(` of a group
// such as `@(a|b)`, or of a set such as `[(]`
const BARE_PARENTHESIS = /(?<![!@+*?[])\(/g

/**
 * Rewrites a glob for the library that finds directories on the disk. For that library, `(a|b)` is plain characters and
 * `@(a|b)` is a group, so each group gets an `@`.
 *
 * An include then matches the same directories as the same glob does in `--ignore`.
 */
export function asDirpathGlob(glob: string): string {
  return glob.replaceAll(BARE_PARENTHESIS, (parenthesis, index: number) => {
    return hasAlternatives(glob.slice(index + 1)) ? `@${parenthesis}` : parenthesis
  })
}

// whether the group that the text starts in has a `|`, not counting a group
// inside it
function hasAlternatives(text: string): boolean {
  const [group, ...others] = withGroupsMasked(text).split(')')
  return others.length > 0 && group.includes('|')
}
