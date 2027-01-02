import { hasWildcard } from './hasWildcard'

/**
 * A glob as it was read before plain parentheses were a part of a name: a group, which matched without them. One that
 * has a wildcard is read so still, and is as it is.
 */
export function withoutGroups(glob: string): string {
  return hasWildcard(glob) ? glob : glob.replaceAll(/\(([^()|]*)\)/g, '$1')
}
