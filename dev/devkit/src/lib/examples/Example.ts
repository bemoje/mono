/** An example file, and what it shows. The paths are from the root. */
export type Example = {
  file: string
  /** The name of the export it shows. */
  name: string
  text: string
  /** The file it shows. */
  source: string
  /** What a user imports the export by. */
  specifier: string
}
