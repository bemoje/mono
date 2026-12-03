import type { FileHashes } from './FileHashes'

/** The hashes of the files of one task, as its globs name them: those it reads, those that decide how, and its output. */
export type TaskFileHashes = {
  readonly inputFileHashes: FileHashes
  readonly configFileHashes: FileHashes
  readonly outputFileHashes: FileHashes
}
