/** The SHA-256 of each file, by its path from the root (absolute when outside it). */
export type FileHashes = Readonly<Record<string, string>>

/** The hashes of the files of one task, as its globs name them: those it reads, those that decide how, and its output. */
export type TaskFileHashes = {
  readonly inputFileHashes: FileHashes
  readonly configFileHashes: FileHashes
  readonly outputFileHashes: FileHashes
}

/**
 * The hashes of the files of one task as they are now. `importedFileHashes`: for a `'related'` task given an import
 * graph, the files that its input files import, directly or through others, and that are not input files themselves.
 * What it reads is its input files and those.
 */
export type TaskFilesNow = TaskFileHashes & {
  readonly importedFileHashes?: FileHashes
}
