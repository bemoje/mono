/** What the file of a profile holds. */
export type Profile = {
  /** The whole file. It is undefined when there is no file. */
  bytes?: Buffer
  encoding: 'utf8' | 'utf16le'
  /** The byte order mark that the file starts with, which is empty when there is none. */
  mark: Buffer
  /** The text after the `mark`. */
  text: string
}
