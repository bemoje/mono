import type { Options } from 'execa'

/**
 * The options of a run of a program: execa's, and who gets Ctrl+C, a listener of output lines and a start in the
 * background.
 *
 * When this process ends, the child ends, and what it started. `detached: true`: neither does.
 * `killDescendants: false`: only the child does. `cleanup: false`: neither does, but on Windows both do, also a
 * daemon that the child started, once the job object holds it: `killDescendants: false` lets that daemon live.
 *
 * On Windows the child is hidden, but not a GUI program, whose own window that would hide too.
 */
export type RunProgramOptions = Options & {
  /**
   * Who gets Ctrl+C of the terminal while the child runs:
   *
   * - `'child'`: the child; this process does not end on it until the child has ended.
   * - `'both'`: both; when this process ends on it, the child's tree is ended.
   * - `'parent'`: this process only.
   *
   * By default `'child'` for a child that reads the terminal (stdin inherited), `'both'` for one that only writes to
   * it, `'parent'` for one that does not touch it. A value that cannot be kept with the other options or on the system
   * is an error.
   */
  ctrlC?: 'child' | 'both' | 'parent'
  /**
   * Told each line the child writes to stdout or stderr, without its line break, as it comes, before the transforms
   * given; the result is as without it. A stream that is not piped (`'inherit'`, `'ignore'`, a file descriptor) is not
   * told. Neither stdout nor stderr piped, or an encoding in which execa gives bytes (`'buffer'`, `'hex'`, `'base64'`,
   * `'base64url'`, `'latin1'`, `'ascii'`), is an error.
   */
  onLine?: (line: string, stream: 'stdout' | 'stderr') => void
  /**
   * Starts a child that goes on when this process ends, and that this process does not wait for: it is detached,
   * unref'd, not ended with this process (`killDescendants: false`), and its failure does not reject unless the reject
   * option says so. Its stdout and stderr go nowhere unless given: a `{ file }` is opened here and given to the child,
   * which writes it itself. On Windows its process id is of a node that holds it in a hidden console, and ends with it;
   * not for a GUI program, which has none. A piped stream, a line listener or an IPC channel is an error: each keeps
   * this process waiting.
   */
  background?: boolean
}
