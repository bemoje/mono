import upath from 'upath'

/**
 * The path of the directory that is `depth` levels above the given path, relative when that is.
 */
export function dirnameDeep(p: string, depth?: number): string {
  const parent = upath.dirname(p)
  return depth && depth > 1 ? dirnameDeep(parent, depth - 1) : parent
}
