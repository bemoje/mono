/** A file of the repo, as a path from its root, and its text: undefined for one that is not text. */
export type RepoText = {
  file: string
  text?: string
  /** Whether the bytes are the text as UTF-8, so that writing it back changes nothing else. */
  isUtf8?: boolean
}
