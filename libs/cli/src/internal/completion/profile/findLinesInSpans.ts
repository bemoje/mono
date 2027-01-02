/** The lines that start within a text or a comment, which `spans` finds: they are no code of their own. */
export function findLinesInSpans(lines: readonly string[], spans: RegExp): ReadonlySet<number> {
  const found = [...lines.join('').matchAll(spans)]
  const inSpans = new Set<number>()
  let lineAt = 0
  for (const [index, line] of lines.entries()) {
    while (found.length && found[0].index + found[0][0].length <= lineAt) {
      found.shift()
    }
    if (found.length && found[0].index < lineAt) {
      inSpans.add(index)
    }
    lineAt += line.length
  }
  return inSpans
}
