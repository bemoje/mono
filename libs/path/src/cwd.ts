import upath from 'upath'

/**
 * Join paths starting from process.cwd()
 */
export function cwd(...p: string[]) {
  return upath.joinSafe(process.cwd(), ...p)
}
