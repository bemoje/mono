import { cutAtBars } from './cutAtBars'

/**
 * Cuts a glob such as `a|b` into its alternatives. Every glob of bfind means any of its alternatives, and each
 * alternative means what it means when it is written alone.
 *
 * An empty alternative is left out, so a glob that has only bars has no alternatives.
 */
export function alternativesOfGlob(glob: string): string[] {
  return cutAtBars(glob).filter(Boolean)
}
