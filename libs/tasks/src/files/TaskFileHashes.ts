/** The SHA-256 of each file, by its path from the root (absolute when outside it). */
export type FileHashes = Readonly<Record<string, string>>

/** The hashes of the files of one task, as its globs name them: those it reads, those that decide how, and its output. */
export type TaskFileHashes = {
  readonly inputFileHashes: FileHashes
  readonly configFileHashes: FileHashes
  readonly outputFileHashes: FileHashes
}

/**
 * The hashes of the files of one task as they are now. `importedFileHashes`: given an import graph, the files that its
 * config files import, directly or through others, and for a `'related'` task those that its input files import, that
 * are none of its input and config files themselves. What it reads is its input and config files and those.
 */
export type TaskFilesNow = TaskFileHashes & {
  readonly importedFileHashes?: FileHashes
}
