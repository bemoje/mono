import upath from 'upath'

/**
 * Join paths starting from process.cwd()
 */
export function cwd(...p: string[]): string {
  return upath.joinSafe(process.cwd(), ...p)
}
