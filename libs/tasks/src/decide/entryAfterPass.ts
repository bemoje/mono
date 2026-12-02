import type { FileHashes } from '../files/TaskFileHashes'
import type { ImportGraph } from '../files/ImportGraph'
import type { Task } from '../task/Task'
import type { TaskDecision } from './TaskDecision'
import type { TaskFilesNow } from '../files/TaskFileHashes'
import type { TaskRecordEntry } from '../record/TaskRecord'
import hashOf from '../internal/hashOf'
import reachable from '../internal/reachable'

/** What {@link entryAfterPass} takes. */
export type EntryAfterPassInput = {
  readonly task: Task
  /** What the task was decided to do at its turn. */
  readonly decision: TaskDecision
  /** Its entry in the record before; undefined when it had none. */
  readonly previousEntry: TaskRecordEntry | undefined
  /** The hashes of its files seen at its turn: those its decision was made from. */
  readonly filesAtTurn: TaskFilesNow
  /** The hashes of its output files after the run, as its globs name them then. */
  readonly outputFileHashesAfterRun: FileHashes
  readonly passedAtMs: number
  /** The import graph its decision was made with. Used for a `'related'` task only. */
  readonly importGraph?: ImportGraph
}

/**
 * The record entry of a task after it passed, or after a skip.
 *
 * - The hash kept of a file it read is the one seen at its turn, except for a file its own output files name: there
 *   it is the one after the run, so that its own rewrite does not run it again. The same goes for a config file. A
 *   file of its own output that is gone after the run leaves.
 * - A file gets its new hash only when every input file it affects was worked on in this run: for a `'related'` task
 *   with an import graph, every input file that imports it, directly or through others; for any other, the file
 *   itself. Otherwise its old hash stays (a new file stays out), so it counts as changed again next time: a narrowed
 *   run does not hide work that a full run still owes.
 * - A run on some files (`scope: 'changed'`) merges: its changed files and the files it worked on get their new hashes
 *   as above, removed files leave (and for a `'related'` task, files it no longer reads), the rest stays.
 * - A run on everything replaces the entry, with only the files that get their new hash as above: when a selection
 *   narrowed it, the others were not seen with this config, so they count as new next time.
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
  const isOwnOutput = (file: string) =>
    hashOf(filesAtTurn.outputFileHashes, file) !== undefined ||
    hashOf(outputFileHashesAfterRun, file) !== undefined
  const kept = (hashes: FileHashes, files: readonly string[]) =>
    files.flatMap((file) => {
      const hash = isOwnOutput(file) ? hashOf(outputFileHashesAfterRun, file) : hashOf(hashes, file)
      return hash === undefined ? [] : [[file, hash] as const]
    })

  // The files that affect an input file that was not worked on: what that file reads
  const graph = input.task.granularity === 'related' ? input.importGraph : undefined
  const workedOn = new Set(decision.files)
  const notWorkedOn = Object.keys(filesAtTurn.inputFileHashes).filter((file) => !workedOn.has(file))
  const owed = reachable(notWorkedOn, (file) => graph?.get(file) ?? [])
  const readHashes = { ...filesAtTurn.importedFileHashes, ...filesAtTurn.inputFileHashes }
  const isDone = (file: string) => !owed.has(file)

  let inputFileHashes: FileHashes
  if (decision.scope === 'everything') {
    inputFileHashes = Object.fromEntries(kept(readHashes, Object.keys(readHashes).filter(isDone)))
  } else {
    const done = [...new Set([...decision.changedFiles, ...decision.files])].filter(isDone)
    // A related task's recorded file that it no longer reads (an import was dropped) leaves
    const previous = previousEntry?.inputFileHashes ?? {}
    const noLongerRead = graph
      ? Object.keys(previous).filter((file) => hashOf(readHashes, file) === undefined)
      : []
    inputFileHashes = {
      ...without(previous, [...decision.removedFiles, ...noLongerRead, ...done]),
      ...Object.fromEntries(kept(readHashes, done)),
    }
  }
  return {
    passedAtMs: input.passedAtMs,
    configFileHashes: sorted(
      Object.fromEntries(kept(filesAtTurn.configFileHashes, Object.keys(filesAtTurn.configFileHashes)))
    ),
    inputFileHashes: sorted(inputFileHashes),
    outputFileHashes: sorted(outputFileHashesAfterRun),
  }
}

/** The hashes without the given files. */
function without(hashes: FileHashes, files: readonly string[]): FileHashes {
  const left = new Set(files)
  return Object.fromEntries(Object.entries(hashes).filter(([file]) => !left.has(file)))
}

/** The hashes by path, sorted, so that the record file stays the same for the same files. */
function sorted(hashes: FileHashes): FileHashes {
  return Object.fromEntries(Object.entries(hashes).sort(([a], [b]) => (a < b ? -1 : 1)))
}
