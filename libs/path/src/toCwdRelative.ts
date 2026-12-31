import upath from 'upath'

/**
 * The path from the current working directory to the given path: the reverse of resolving it.
 */
export function toCwdRelative(p: string): string {
  return upath.relative(process.cwd(), p)
}
