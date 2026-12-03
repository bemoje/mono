/** The SHA-256 of each file, by its path from the root (absolute when outside it). */
export type FileHashes = Readonly<Record<string, string>>
