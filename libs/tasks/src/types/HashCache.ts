/**
 * Where hashes are kept between calls, by absolute path: a `Map`, or an object that keeps only some (a run never keeps
 * the hash of a file that one of its tasks may write).
 */
export type HashCache = {
  readonly get: (file: string) => Promise<string | undefined> | undefined
  readonly set: (file: string, hash: Promise<string | undefined>) => unknown
}
