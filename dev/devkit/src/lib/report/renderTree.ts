/**
 * Text of nested lists and records of strings, every entry on a line of its own: a record as its keys, each followed by
 * its value one level in; an empty list or record as none, in brackets.
 */
export function renderTree(value: object, indent = ''): string {
  if (Array.isArray(value)) {
    return value
      .map((entry) => {
        return `${indent}${entry}`
      })
      .join('\n')
  }
  return Object.entries(value)
    .map(([key, child]) => {
      if (typeof child !== 'object' || child === null) {
        return `${indent}${key}: ${String(child)}`
      }
      return Object.keys(child).length
        ? `${indent}${key}:\n${renderTree(child, `${indent}  `)}`
        : `${indent}${key}: (none)`
    })
    .join('\n')
}
