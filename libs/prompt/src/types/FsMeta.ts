import type { Meta } from './Meta'

/**
 * Meta data of a choice that is a file system entry, which also tells whether it is a directory.
 */
export interface FsMeta extends Meta {
  isDir: boolean
}
