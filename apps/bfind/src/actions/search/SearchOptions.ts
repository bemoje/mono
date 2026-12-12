/** The options of `bfind files`, as what is typed in its prompt gives them (`parseSearchInput`). */
export type SearchOptions = {
  /** globs that each must match the path of a file: one without wildcards is found anywhere in it (`pathGlobsOf`) */
  filepath?: string[]
  /** globs of which none may match the path of a file */
  ignoreFilepath?: string[]
  /** globs that each must match the name of a file, as those of `filepath` the path */
  basename?: string[]
  /** globs of which none may match the name of a file */
  ignoreBasename?: string[]
  /** regexes that each must match the content of a file, plain or `/regex/flags` (`contentTermsOf`) */
  text?: string[]
  /** the directory to search, as written: `.` is the current working directory */
  cwd?: string
  /** show the paths relative to the current working directory, and search only it when `cwd` is not given */
  relative?: boolean
  /** the extensions of the files to search, with or without the dot: all when not given */
  ext?: string[]
  /** the extensions of the files not to search */
  ignoreExt?: string[]
  /** what enter in the prompt does with the files selected, without asking: `SEARCH_ACTIONS`, as typed */
  action?: string[]
}
