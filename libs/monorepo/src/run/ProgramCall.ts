/**
 * A program with its arguments, as the engine starts it (`runProgram` of `@bemoje/node`), and the same as a person
 * types it, to print: `yarn run test` where the program is node with the JavaScript file of corepack's yarn.
 */
export type ProgramCall = {
  /** The program: a name looked for on the PATH, or a path. */
  readonly program: string
  /** Its arguments, each as it reaches the program. */
  readonly args: readonly string[]
  /** As a person types it, to print. Never run: words with spaces in it are not quoted. */
  readonly typed: string
}
