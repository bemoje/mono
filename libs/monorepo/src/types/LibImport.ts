/** An import statement of one export of a lib. */
export type LibImport = {
  /** The name it imports. */
  readonly name: string
  /** The package name of the lib. */
  readonly packageName: string
  /** The statement, as `dk report import-statements` prints it. */
  readonly statement: string
}
