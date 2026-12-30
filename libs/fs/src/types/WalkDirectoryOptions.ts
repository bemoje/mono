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
   * Follow symbolic links.
   */
  followSymlinks?: boolean

  /**
   * On filesystems where inodes are not unique (eg. windows), some files may not be walked due to inode collision.
   * Turning off this behavior may be required but at the same time may lead to hitting the depth limit via a link loop.
   */
  ignoreInodes?: boolean
}
