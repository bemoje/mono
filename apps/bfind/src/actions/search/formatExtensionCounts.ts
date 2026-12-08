import upath from 'upath'

/**
 * How many of the paths have each file extension, the most first, as one line of at most `width` characters: as many
 * extensions as fit. A file without an extension counts as `(none)`.
 */
export function formatExtensionCounts(paths: string[], width: number): string {
  const counts = new Map<string, number>()
  for (const fspath of paths) {
    const ext = upath.extname(fspath).toLowerCase() || '(none)'
    counts.set(ext, (counts.get(ext) ?? 0) + 1)
  }
  let line = ''
  for (const [ext, count] of [...counts].sort((a, b) => b[1] - a[1])) {
    const next = `${line ? `${line}  ` : ''}${ext} ${count}`
    if (next.length > width) {
      break
    }
    line = next
  }
  return line
}
