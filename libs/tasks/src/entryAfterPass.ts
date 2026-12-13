import type { EntryAfterPassInput } from './types/EntryAfterPassInput'
import type { FileHashes } from './types/FileHashes'
import type { TaskRecordEntry } from './types/TaskRecordEntry'
import { closureFingerprints } from './internal/closureFingerprints'
import { configFileKeys } from './internal/configFileKeys'
import { hashOf } from './internal/hashOf'

/**
 * The record entry of a task after it passed, or after a skip.
 *
 * - What is kept of each input file it worked on is what `decideTask` compares: its hash, or for a `'related'` task
 *   with an import graph the fingerprint of its closure (the file and every file it reaches through the graph, each
 *   with its hash). Both are of the files as seen at its turn, except for a file its own output files name: there the
 *   hash after the run counts, so that its own rewrite does not run it again. The same goes for a config file, which is
 *   kept as `decideTask` compares it too: with an import graph that has it, the fingerprint of its closure. An input
 *   file of its own output that is gone after the run leaves.
 * - A run on some files (`scope: 'changed'`) merges: the input files it worked on get what they are now, removed files
 *   leave, the rest stays as it was.
 * - A run on everything replaces the entry, with only the files it worked on: when a selection narrowed it, the others
 *   were not seen with this config, so they count as new next time.
 * - The output files are those after the run.
 * - A skip keeps the entry, without the files it says were removed. A group leaves no entry.
 *
 * A teardown leaves no entry: it is not given to this function.
 */
export function entryAfterPass(input: EntryAfterPassInput): TaskRecordEntry | undefined {
  const { decision, previousEntry, filesAtTurn, outputFileHashesAfterRun } = input
  if (decision.kind === 'group') {
    return undefined
  }
  if (decision.kind === 'skip') {
    return previousEntry && decision.removedFiles.length > 0
      ? { ...previousEntry, inputFileHashes: without(previousEntry.inputFileHashes, decision.removedFiles) }
      : previousEntry
  }
  const isOwnOutput = (file: string) => {
    return (
      hashOf(filesAtTurn.outputFileHashes, file) !== undefined ||
      hashOf(outputFileHashesAfterRun, file) !== undefined
    )
  }
  /** A file's hash as it counts: after the run for its own output, else as seen at its turn. */
  const hashKept = (hashes: FileHashes, file: string) => {
    return isOwnOutput(file) ? hashOf(outputFileHashesAfterRun, file) : hashOf(hashes, file)
  }
  const kept = (hashes: FileHashes, files: readonly string[]) => {
    return files.flatMap((file) => {
      const hash = hashKept(hashes, file)
      return hash === undefined ? [] : [[file, hash] as const]
    })
  }

  // What is kept of each input file it worked on: its hash, or the fingerprint of its closure
  const graph = input.task.granularity === 'related' ? input.importGraph : undefined
  const readHashes = {
    ...filesAtTurn.importedFileHashes,
    ...filesAtTurn.configFileHashes,
    ...filesAtTurn.inputFileHashes,
  }
  const workedOn = kept(filesAtTurn.inputFileHashes, decision.files).map(([file]) => {
    return file
  })
  const keys = graph
    ? Object.entries(
        closureFingerprints(
          workedOn,
          (file) => {
            return hashKept(readHashes, file)
          },
          graph
        )
      )
    : kept(filesAtTurn.inputFileHashes, workedOn)
  const inputFileHashes =
    decision.scope === 'everything'
      ? Object.fromEntries(keys)
      : {
          ...without(previousEntry?.inputFileHashes ?? {}, [...decision.removedFiles, ...decision.files]),
          ...Object.fromEntries(keys),
        }
  return {
    passedAtMs: input.passedAtMs,
    configFileHashes: sorted(
      configFileKeys(
        Object.keys(filesAtTurn.configFileHashes),
        (file) => {
          return hashKept(readHashes, file)
        },
        input.importGraph
      )
    ),
    inputFileHashes: sorted(inputFileHashes),
    outputFileHashes: sorted(outputFileHashesAfterRun),
  }
}

/** The hashes without the given files. */
function without(hashes: FileHashes, files: readonly string[]): FileHashes {
  const left = new Set(files)
  return Object.fromEntries(
    Object.entries(hashes).filter(([file]) => {
      return !left.has(file)
    })
  )
}

/** The hashes by path, sorted, so that the record file stays the same for the same files. */
function sorted(hashes: FileHashes): FileHashes {
  return Object.fromEntries(
    Object.entries(hashes).sort(([a], [b]) => {
      return a < b ? -1 : 1
    })
  )
}
