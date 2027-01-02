// Parentheses without a `|`, and the `+` or `?` after them. A group with a
// character before it, such as `@(a)`, does not match
const PLAIN_PARENTHESES = /(?<![!@+*?[])\(([^()|]*)\)([+?](?!\())?/g

// a set such as `[!a]`, in which the library took the `!` for one of the
// characters
const NEGATED_SET = /\[!([^\]]+)\]/g

/**
 * Rewrites a glob from an earlier version, so that it still matches the same paths. In that version, plain parentheses
 * were a group, which matched a path without them, and the `!` in a set such as `[!a]` was one of its characters.
 */
export function withoutGroups(glob: string): string {
  let [written, before] = [glob.replaceAll(NEGATED_SET, '[$1!]'), '']
  while (written !== before) {
    ;[before, written] = [written, written.replaceAll(PLAIN_PARENTHESES, ungrouped)]
  }
  return written
}

function ungrouped(_group: string, text: string, times?: string): string {
  return times ? `${times}(${text})` : text
}
