import { isWindows } from '@bemoje/os/isWindows'

/**
 * What a path alternative after a `|` was of, when the library was handed the whole glob: a `**` at its start took no
 * slash there, so it stood for the root of a drive alone.
 */
export function afterBarOfBefore(alternative: string): string {
  return alternative.replace(/^\*\*(?=\/)/, isWindows() ? '?:' : '')
}
