import type { Options } from 'execa'

/**
 * The options of `runProgram`: execa's, and who gets Ctrl+C of the terminal while the child runs:
 *
 * - `'child'`: the child; this process does not end on it until the child has ended.
 * - `'both'`: both; when this process ends on it, the child's tree is ended.
 * - `'parent'`: this process only.
 *
 * By default `'child'` for a child that reads the terminal (stdin inherited), `'both'` for one that only writes to it,
 * `'parent'` for one that does not touch it. A value that cannot be kept with the other options or on the system is
 * an error.
 *
 * `onLine` is told each line the child writes to stdout or stderr, without its line break, as it comes, before the
 * transforms given; the result is as without it. A stream that is not piped (`'inherit'`, `'ignore'`, a file
 * descriptor) is not told. Neither stdout nor stderr piped, or an encoding in which execa gives bytes (`'buffer'`,
 * `'hex'`, `'base64'`, `'base64url'`, `'latin1'`, `'ascii'`), is an error.
 */
export type RunProgramOptions = Options & {
  ctrlC?: 'child' | 'both' | 'parent'
  onLine?: (line: string, stream: 'stdout' | 'stderr') => void
}
