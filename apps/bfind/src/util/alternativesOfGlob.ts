import { cutAtBars } from './cutAtBars'

/**
 * The globs that a glob is either of, as `a|b` is: every glob that bfind reads is read as these, each as if it were
 * written alone. None for one that has only bars.
 */
export function alternativesOfGlob(glob: string): string[] {
  return cutAtBars(glob).filter(Boolean)
}
