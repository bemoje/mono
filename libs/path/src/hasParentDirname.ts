import { escapeRegExp } from 'es-toolkit/string/escapeRegExp'

/**
 * Whether fspath is a subpath of a parent directory with the given name.
 */
export function hasParentDirname(fspath: string, name: string): boolean {
  return new RegExp(`(^|[/\\\\])${escapeRegExp(name)}[/\\\\]`).test(fspath)
}
