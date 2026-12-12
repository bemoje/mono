/** The options of `bfind search`, as what is typed in its prompt gives them (`parseSearchInput`). */
export type SearchOptions = {
  /** globs that each must match the path of a file: one without wildcards is found anywhere in it (`pathGlobsOf`) */
  path?: string[]
  /** globs of which none may match the path of a file */
  ignorePath?: string[]
  /** regexes that each must match the content of a file: `^` and `$` are the ends of a line */
  file?: string[]
  /** the regexes of the content match the case too: without it, the case is ignored */
  caseSensitive?: boolean
  /** the directory to search, as written: `.` is the current working directory */
  cwd?: string
  /** show the paths relative to the current working directory, and search only it when `cwd` is not given */
  relative?: boolean
  /** the extensions of the files to search: all when not given */
  ext?: string[]
  /** the extensions of the files not to search */
  ignoreExt?: string[]
  /** the file types of the files to search (`getFileTypes`): all when not given */
  type?: string[]
  /** the file types of the files not to search */
  ignoreType?: string[]
}
