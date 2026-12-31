import path from 'path'

/**
 * Whether a path is a relative string, ie. not absolute.
 */
export function isRelative(p: string): boolean {
  return !path.isAbsolute(p)
}
