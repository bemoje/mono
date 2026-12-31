import { countBy } from 'es-toolkit/array/countBy'
import upath from 'upath'

const NO_EXTENSION = '(none)'
const SEPARATOR = '  '

/**
 * How many of the paths have each file extension, the most first, as one line of at most `width` characters: as many
 * extensions as fit. A file without an extension counts as `(none)`.
 */
export function formatExtensionCounts(paths: readonly string[], width: number): string {
  const counts = countBy(paths, (fspath) => {
    return upath.extname(fspath).toLowerCase() || NO_EXTENSION
  })
  const mostFirst = Object.entries(counts).sort(([, a], [, b]) => {
    return b - a
  })
  let line = ''
  for (const [ext, count] of mostFirst) {
    const longer = [line, `${ext} ${count}`].filter(Boolean).join(SEPARATOR)
    if (longer.length > width) {
      break
    }
    line = longer
  }
  return line
}
