import type { FileHashes } from './FileHashes'
import type { TaskFileHashes } from './TaskFileHashes'

/**
 * The hashes of the files of one task as they are now. `importedFileHashes`: given an import graph, the files that its
 * config files import, directly or through others, and for a `'related'` task those that its input files import, that
 * are none of its input and config files themselves. What it reads is its input and config files and those.
 */
export type TaskFilesNow = TaskFileHashes & {
  readonly importedFileHashes?: FileHashes
}
