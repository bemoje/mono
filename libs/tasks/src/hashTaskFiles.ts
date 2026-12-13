import type { FileHashes } from './types/FileHashes'
import type { HashCache } from './types/HashCache'
import type { ImportGraph } from './types/ImportGraph'
import type { Task } from './types/Task'
import type { TaskFilesNow } from './types/TaskFilesNow'
import { expandGlobs } from './expandGlobs'
import { hashFile } from './hashFile'
import { reachable } from './internal/reachable'
import { resolveGlobs } from './internal/resolveGlobs'
import { taskInMode } from './internal/taskInMode'
import upath from 'upath'
import { toError } from '@bemoje/object/toError'

/** How many files are read at once. */
const CONCURRENCY = 32

/**
 * Finds the files of a task as its globs name them now, and hashes each. Its output files are those of `fixable` too,
 * with fix on or off, so that a pass with one counts with the other. Given an import graph, also the files that its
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
  const filesOf = async (globs: readonly string[] | undefined) => {
    return globs ? await expandGlobs(globs, { root, ...(options.ignore ? { ignore: options.ignore } : {}) }) : []
  }

  const inputFiles = await filesOf(resolveGlobs(task, 'inputFiles', root))
  const configFiles = await filesOf(resolveGlobs(task, 'configFiles', root))
  const outputFiles = await Promise.all(taskInMode(task, true).outputGlobs(root).map(filesOf))
  const { importGraph } = options
  const own = new Set([...inputFiles, ...configFiles])
  const starts = [...configFiles, ...(task.granularity === 'related' ? inputFiles : [])]
  const importedFiles = importGraph
    ? [
        ...reachable(starts, (file) => {
          return importGraph.get(file) ?? []
        }),
      ]
        .filter((file) => {
          return !own.has(file)
        })
        .sort()
    : []
  return {
    inputFileHashes: await hashesOf(inputFiles),
    configFileHashes: await hashesOf(configFiles),
    outputFileHashes: await hashesOf([...new Set(outputFiles.flat())].sort()),
    importedFileHashes: await hashesOf(importedFiles),
  }
}

/** A file that is not there has no hash; any other error is thrown again. */
function orMissing(error: unknown): undefined {
  if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'ENOENT') {
    return
  }
  throw toError(error)
}
