/**
 * Which paths of a directory tree are walked, and what is given for each.
 */
export interface WalkDirectoryOptions {
  /**
   * Return stats for each path.
   */
  stats?: boolean

  /**
   * Only return either files or directories.
   */
  only?: 'files' | 'directories'

  /**
   * Recursion depth limit.
   */
  maxDepth?: number

  /**
   * Determine whether to walk a given directory.
   */
  filter?: (dirpath: string, basename: string) => boolean

  /**
   * Follow symbolic links: what each leads to is given too, by its real path where that is not
   * below the directory walked, and walked. Each path is given once, and a circle of links ends.
   */
  followSymlinks?: boolean

  /**
   * @deprecated Has no effect: no path is left out for its inode.
   */
  ignoreInodes?: boolean
}
