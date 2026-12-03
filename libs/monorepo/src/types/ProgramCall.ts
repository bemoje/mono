/**
 * A program with its arguments, as `run` of `@bemoje/run` starts it, and the same as a person types it, to print:
 * `yarn install` where the program is node with the JavaScript file of corepack's yarn.
 */
export type ProgramCall = {
  /** The program: a name looked for on the PATH, or a path. */
  readonly program: string
  /** Its arguments, each as it reaches the program. */
  readonly args: readonly string[]
  /** As a person types it, to print. Never run: words with spaces in it are not quoted. */
  readonly typed: string
}
