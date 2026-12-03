import type { FileHashes } from './TaskFileHashes'
import type { FilesKey } from '../internal/resolveGlobs'
import type { ImportGraph } from './ImportGraph'
import type { Task } from '../task/Task'
import type { TaskFilesNow } from './TaskFileHashes'
import { expandGlobs } from './expandGlobs'
import { hashFile } from './hashFile'
import reachable from '../internal/reachable'
import resolveGlobs from '../internal/resolveGlobs'
import upath from 'upath'

/**
 * Where hashes are kept between calls, by absolute path: a `Map`, or an object that keeps only some (a run never keeps
 * the hash of a file that one of its tasks may write).
 */
export type HashCache = {
  readonly get: (file: string) => Promise<string | undefined> | undefined
  readonly set: (file: string, hash: Promise<string | undefined>) => unknown
}

/** How many files are read at once. */
const CONCURRENCY = 32

/**
 * Finds the files of a task as its globs name them now, and hashes each. Given an import graph, also the files that its
 * config files import, directly or through others, and for a `'related'` task those that its input files import
 * (`importedFileHashes`); one of those that is not on disk is left out, and so is one of its input or config files.
 *
 * @param options.ignore - The ignore list of the run. Default: `defaultIgnore`.
 * @param options.hashCache - Hashes by absolute path, shared by the calls that may take a file to be unchanged in
 * between (the tasks of one plan). Without it, every file is read.
 */
export async function hashTaskFiles(
  task: Task,
  options: {
    readonly root: string
    readonly ignore?: readonly string[]
    readonly hashCache?: HashCache
    readonly importGraph?: ImportGraph
  }
): Promise<Required<TaskFilesNow>> {
  const root = upath.resolve(options.root)
  const hashCache = options.hashCache ?? new Map<string, Promise<string | undefined>>()
  const hashesOf = async (files: readonly string[]): Promise<FileHashes> => {
    const hashes: Record<string, string> = {}
    for (let start = 0; start < files.length; start += CONCURRENCY) {
      const batch = files.slice(start, start + CONCURRENCY)
      const batchHashes = await Promise.all(
        batch.map((file) => {
          const absolute = upath.resolve(root, file)
          const hash = hashCache.get(absolute) ?? hashFile(absolute).catch(orMissing)
          hashCache.set(absolute, hash)
          return hash
        })
      )
      batch.forEach((file, index) => {
        if (batchHashes[index] !== undefined) {
          hashes[file] = batchHashes[index]
        }
      })
    }
    return hashes
  }
  const filesOf = async (key: FilesKey) => {
    const globs = resolveGlobs(task, key, root)
    return globs ? await expandGlobs(globs, { root, ...(options.ignore ? { ignore: options.ignore } : {}) }) : []
  }

  const inputFiles = await filesOf('inputFiles')
  const configFiles = await filesOf('configFiles')
  const { importGraph } = options
  const own = new Set([...inputFiles, ...configFiles])
  const starts = [...configFiles, ...(task.granularity === 'related' ? inputFiles : [])]
  const importedFiles = importGraph
    ? [...reachable(starts, (file) => importGraph.get(file) ?? [])].filter((file) => !own.has(file)).sort()
    : []
  return {
    inputFileHashes: await hashesOf(inputFiles),
    configFileHashes: await hashesOf(configFiles),
    outputFileHashes: await hashesOf(await filesOf('outputFiles')),
    importedFileHashes: await hashesOf(importedFiles),
  }
}

/** A file that is not there has no hash; any other error is thrown again. */
function orMissing(error: unknown): undefined {
  if ((error as { code?: unknown }).code === 'ENOENT') {
    return
  }
  throw error
}
