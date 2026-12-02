import toUnix from '../internal/toUnix'

// A UNC root (//server/share/), a drive with or without a slash (C:/ or C:), or a slash
const ROOT = /^(?:\/\/[^/]+\/[^/]+\/?|[A-Za-z]:\/?|\/)/

/**
 * Returns the root directory of a given path.
 */
export function root(p: string) {
  return ROOT.exec(toUnix(p))?.[0] ?? ''
}
