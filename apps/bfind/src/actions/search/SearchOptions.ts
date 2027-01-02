/** What a search asks for, as its command line and its prompt give it. */
export type SearchOptions = {
  /**
   * the globs given without an option that have an alternative without `*` or `?`, which is a text that the path of a
   * file below the directory searched has, an absolute one at its start. It must have each glob, by any part of `a|b`,
   * and none with `!` before it
   */
  anywhereGlobs?: string[]
  /**
   * those of `--glob`, and those given without an option that have `*` or `?` in every alternative: each must be of the path below the
   * directory searched, by either part of `a|b`, none with `!`
   */
  glob?: string[]
  /** regexes that each must match the path below the directory searched, none with `!` before it */
  regex?: string[]
  /** ignore the case in the globs and the regexes of the path */
  caseInsensitive?: boolean
  /** regexes that each must match the content of a file, plain or `/regex/flags` */
  contentRegex?: string[]
  /** show after each path the line and column of the first match of the first regex of the content, if there is one */
  lineNumbers?: boolean
  /** the content of a file larger than this many megabytes is not searched: of any size when left out */
  contentSearchMaxSizeMb?: number
  /** the directory to search, as written: the current working directory when none is, as `.` */
  cwd?: string
  /** show every path absolute, also one below the current working directory */
  absolute?: boolean
  /** the extensions of the files to search, with or without the dot, all when none; not those with `!` */
  ext?: string[]
  /** search in the prompt; else search once */
  interactive?: boolean
  /** how many of the paths found the prompt shows at most: all when zero or left out */
  maxPromptResults?: number
  /** open each file found: with this command, or with the app of the OS when it is empty */
  open?: string
  /** print the paths found */
  pipe?: boolean
  /** copy the paths found, or the command of the search, to the clipboard */
  clip?: 'paths' | 'command'
  /** an index older than this is built anew: only when it is given, as by a preset, and no option of the prompt */
  reindexAfterMinutes?: number
  /** the presets named: what they hold is in the other fields */
  presets?: string[]
}
