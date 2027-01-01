/** A profile of a shell as it is read. */
export type Profile = {
  /** none where there is no file */
  bytes?: Buffer
  encoding: 'utf8' | 'utf16le'
  /** its byte order mark, empty without one */
  mark: Buffer
  /** what follows the mark */
  text: string
}
