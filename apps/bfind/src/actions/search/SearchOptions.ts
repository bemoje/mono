/** The options of `bfind search`, as what is typed in its prompt gives them (`parseSearchInput`). */
export type SearchOptions = {
  /** each must be in the path of a file */
  path?: string[]
  /** each must be in the content of a file */
  file?: string[]
  cwd?: boolean
  relative?: boolean
}
