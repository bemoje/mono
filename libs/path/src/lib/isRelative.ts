import pathe from 'pathe'

/**
 * Whether a path is a relative string, ie. not absolute.
 */
export function isRelative(p: string) {
  // As on Windows in node, a path that starts with a slash is absolute: pathe does not count a device path (//./x)
  return !/^[/\\]/.test(p) && !pathe.isAbsolute(p)
}
