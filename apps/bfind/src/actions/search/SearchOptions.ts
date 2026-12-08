export type SearchOptions = {
  pipe?: boolean
  cwd?: boolean
  relative?: boolean
  /** `f` for files only, `d` for directories only; both when not given */
  only?: string
  fileSearchTerms?: string[]
}
