import type { Options } from 'execa'

/**
 * Execa's options, and who gets Ctrl+C of the terminal while the child runs:
 *
 * - `'child'`: the child; this process does not end on it until the child has ended.
 * - `'both'`: both; when this process ends on it, the child's tree is ended.
 * - `'parent'`: this process only.
 *
 * By default `'child'` for a child that reads the terminal (stdin inherited), `'both'` for one that only writes to it,
 * `'parent'` for one that does not touch it. A value that cannot be kept with the other options or on the system is
 * an error.
 */
export type RunOptions = Options & { ctrlC?: 'child' | 'both' | 'parent' }
