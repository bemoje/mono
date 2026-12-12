/** The options of `bfind search`, as what is typed in its prompt gives them (`parseSearchInput`). */
export type SearchOptions = {
  /** each must be in the path of a file */
  path?: string[]
  /** a glob the path must match: below the directory searched (`cwd`), at any depth unless it is absolute */
  glob?: string
  /** each must be in the content of a file */
  file?: string[]
  /** regexes that each must match the content of a file, ignoring case: `^` and `$` are the ends of a line */
  regex?: string[]
  /** the directory to search, as written: `.` is the current working directory */
  cwd?: string
  /** show the paths relative to the current working directory, and search only it when `cwd` is not given */
  relative?: boolean
  /** the extensions of the files to search: all when not given */
  ext?: string[]
  /** the file types of the files to search (`getFileTypes`): all when not given */
  type?: string[]
}
