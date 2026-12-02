import type { FileHashes } from '../files/TaskFileHashes'

/** The hash of a file, or undefined when it has none: also for a path such as `constructor`. */
export default function hashOf(hashes: FileHashes, file: string): string | undefined {
  return Object.hasOwn(hashes, file) ? hashes[file] : undefined
}
