/** An import statement of one export of a lib. */
export type LibImport = {
  /** The name it imports. */
  readonly name: string
  readonly packageName: string
  /** The statement, as a file that imports it writes it. */
  readonly statement: string
}
