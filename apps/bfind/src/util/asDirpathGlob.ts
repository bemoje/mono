import { withGroupsMasked } from './withGroupsMasked'

// One that a character before it makes another group, and a set of it, are not
const BARE_PARENTHESIS = /(?<![!@+*?[])\(/g

/**
 * A glob as the library that looks for directories on the disk reads it: a group `(a|b)`, which it takes for
 * characters, is `@(a|b)` there. So an include is of the directories that the same glob of `--ignore` is of.
 */
export function asDirpathGlob(glob: string): string {
  return glob.replaceAll(BARE_PARENTHESIS, (parenthesis, index: number) => {
    return hasAlternatives(glob.slice(index + 1)) ? `@${parenthesis}` : parenthesis
  })
}

// Whether the group that the text starts in has a bar of its own
function hasAlternatives(text: string): boolean {
  const [group, ...others] = withGroupsMasked(text).split(')')
  return others.length > 0 && group.includes('|')
}
