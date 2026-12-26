import upath from 'upath'

/**
 * Converts a path string or array of path segments into an array of path segments, normalized with upath.
 *
 * @example
 * ```ts
 * toPathArray('/usr//lib/../bin/') // ['', 'usr', 'bin']
 * toPathArray(['src', 'a\\b']) // ['src', 'a', 'b']
 * ```
 */
export function toPathArray(path: string | readonly string[]): string[] {
  return upath.normalizeTrim(upath.join(...[path].flat())).split(upath.sep)
}
