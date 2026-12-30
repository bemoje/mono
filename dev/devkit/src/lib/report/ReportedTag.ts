/** A tag of the repo, with the number of files of the repo that have it. */
export interface ReportedTag {
  name: string
  /** What a tag that devkit provides means; null for one of the repo config, where its name and globs say it. */
  what: string | null
  /** Its globs as the repo config writes them, or, for one devkit provides, as devkit made them. */
  globs: string[]
  /** Whether devkit provides it, and the repo config does not write it. */
  isProvided: boolean
  files: number
}
