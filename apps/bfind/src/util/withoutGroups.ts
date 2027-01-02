// Parentheses without alternatives, and not those of `@(...)` and the like,
// with what said how often they are matched
const PLAIN_PARENTHESES = /(?<![!@+*?[])\(([^()|]*)\)([+?](?!\())?/g

// A set of all but its characters, which the library took for one of those and
// of the mark before them
const NEGATED_SET = /\[!([^\]]+)\]/g

/**
 * A glob of before as it is written now: plain parentheses were a group, which matched without them, and the `!` of a
 * set was a character of it.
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
