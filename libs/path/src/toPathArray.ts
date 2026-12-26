const SEPARATOR = /[\\/]/
const LEADING_SEPARATORS = /^[\\/]+/
const DRIVE = /^[A-Za-z]:$/

/**
 * Splits a path, a string or segments, into its segments, the same on every platform. Both separators split, `.` and
 * empty segments go, and `..` takes the segment before it. The current folder is `[]` and the root is `['']`: an
 * absolute path starts with an empty segment, and a path to a server with two.
 *
 * @example
 * ```ts
 * toPathArray('/usr//lib/../bin/') // ['', 'usr', 'bin']
 * toPathArray(['src', 'a\\b']) // ['src', 'a', 'b']
 * toPathArray('C:\\Users\\') // ['C:', 'Users']
 * toPathArray('//server/share') // ['', '', 'server', 'share']
 * ```
 */
export function toPathArray(path: string | readonly string[]): string[] {
  const separatorCount = countLeadingSeparators(path)
  const isAbsolute = separatorCount > 0
  let segments: string[] = []
  for (const segment of [path].flat().join('/').split(SEPARATOR)) {
    if (segment === '..') {
      segments = parentOf(segments, isAbsolute)
    } else if (segment !== '' && segment !== '.') {
      segments.push(segment)
    }
  }
  return [...rootOf(separatorCount, segments), ...segments]
}

/** What the path starts with: nothing when relative, an empty segment when absolute, two when it leads to a server. */
function rootOf(separatorCount: number, segments: readonly string[]): string[] {
  if (separatorCount === 0) {
    return []
  }
  const isToServer = separatorCount === 2 && segments.length > 0
  return isToServer ? ['', ''] : ['']
}

/** How many separators the path starts with. Of segments as `toPathArray` returns them: how many empty ones. */
function countLeadingSeparators(path: string | readonly string[]): number {
  if (typeof path === 'string') {
    return path.length - path.replace(LEADING_SEPARATORS, '').length
  }
  const firstFilled = path.findIndex((segment) => {
    return segment !== ''
  })
  const emptyCount = firstFilled === -1 ? path.length : firstFilled
  return emptyCount > 0 ? emptyCount : countLeadingSeparators(path[0] ?? '')
}

/** The segments one `..` further: without the last one, the same at a root or a drive, and with `..` above the start. */
function parentOf(segments: readonly string[], isAbsolute: boolean): string[] {
  const last = segments.at(-1)
  if (last === undefined || last === '..') {
    return isAbsolute ? [...segments] : [...segments, '..']
  }
  const isDriveAlone = !isAbsolute && segments.length === 1 && DRIVE.test(last)
  return isDriveAlone ? [...segments] : segments.slice(0, -1)
}
