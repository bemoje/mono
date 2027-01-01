// `*`, `?`, a set, braces, an extglob, or parentheses with alternatives. Not
// plain parentheses, which names have, as `Program Files (x86)`
const WILDCARD = /[*?[{]|[!+@]\(|\([^()]*\|/

/** Whether a glob says more than one name or path. */
export function hasWildcard(glob: string): boolean {
  return WILDCARD.test(glob)
}
