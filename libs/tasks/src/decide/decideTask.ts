import type { ImportGraph } from '../files/ImportGraph'
import type { Task } from '../task/Task'
import type { TaskDecision } from './TaskDecision'
import type { TaskFilesNow } from '../files/TaskFileHashes'
import type { TaskRecordEntry } from '../record/TaskRecord'
import closureFingerprints from '../internal/closureFingerprints'
import configFileKeys from '../internal/configFileKeys'
import hashOf from '../internal/hashOf'
import { isSelected } from '../files/isSelected'

/** What {@link decideTask} takes. */
export type DecideTaskInput = {
  readonly task: Task
  /** Its entry in the record; undefined when it has none. */
  readonly entry: TaskRecordEntry | undefined
  /** The hashes of its files as they are now: at its turn, never earlier. */
  readonly files: TaskFilesNow
  /** The globs of the run; empty when it is not narrowed. */
  readonly selection: readonly string[]
  readonly root: string
  /** The run ignores the record. */
  readonly isForced: boolean
  /** It is a teardown of a task in the run: never skipped. */
  readonly isTeardown?: boolean
  /** What the files of the repo import. Without it, a `'related'` task is decided as a `'whole'` one. */
  readonly importGraph?: ImportGraph
}

/**
 * What one task has to do now. In this order:
 *
 * 1. No `run`: a group, nothing to do. A teardown runs, everything: it is never skipped.
 * 2. No `inputFiles` declared: it runs, everything.
 * 3. The run is forced, or 4. it has no record entry: everything.
 * 5. A config file is changed, new or gone against the entry: everything. Given an import graph, a config file that the
 *    graph has (one of code) is compared by the fingerprint of its closure: a change in a file it imports, directly or
 *    through others, is a change of the config.
 * 6. A recorded output file that is not also an input is changed or gone: everything.
 * 7. Otherwise the changed input files (new, or another hash than recorded) and the removed ones (recorded, gone): none,
 *    it is skipped. `'whole'`: everything. `'file'`: the changed files only; with only removed files it has nothing to
 *    run. A `'file'` task counts the files within the selection; a `'whole'` task cannot be narrowed, and counts all.
 *
 * A `'related'` task given an import graph is decided as a `'file'` task, by the fingerprint of each input file's closure
 * instead of its hash: the file and every file it reaches through the graph, each with its hash. An input file whose
 * closure changed, came or went is to be worked on. Without a graph it is decided as `'whole'`.
 *
 * Everything is the input files within the selection for a task that can be narrowed (skipped when there are none),
 * and all of them for a `'whole'` task.
 */
export function decideTask(input: DecideTaskInput): TaskDecision {
  const { task, entry, files, selection, root, importGraph } = input
  if (!task.run) {
    return { kind: 'group', reason: 'a group: it passes when what it depends on passed' }
  }
  const inputs = Object.keys(files.inputFileHashes).sort()
  // What it reads: an input file may import a config file too, and a config file an input file
  const readNow = { ...files.importedFileHashes, ...files.configFileHashes, ...files.inputFileHashes }
  const isRelated = task.granularity === 'related' && importGraph !== undefined
  const isWhole = task.granularity === 'whole' || (task.granularity === 'related' && !isRelated)
  // A whole task cannot be narrowed: it counts every change
  const isCounted = isWhole ? () => true : (file: string) => isSelected(file, selection, root)
  const { changed, removed } = changesOf(input, inputs, readNow, isRelated, isCounted)

  if (input.isTeardown) {
    return run('a teardown: never skipped', 'everything', inputs, true, changed, [])
  }
  if (task.inputFiles === undefined) {
    return run('it declares no input files', 'everything', [], true, [], [])
  }
  const everything = (reason: string): TaskDecision => {
    const work = inputs.filter(isCounted)
    return work.length === 0 && selection.length > 0
      ? { kind: 'skip', reason: 'none of its input files is in the selection', removedFiles: [] }
      : run(reason, 'everything', work, work.length === inputs.length, changed, removed)
  }

  if (input.isForced) {
    return everything('forced')
  }
  if (!entry) {
    return everything('no pass recorded')
  }
  const configOrOutputChange = configOrOutputChangeOf(entry, files, readNow, importGraph)
  if (configOrOutputChange !== undefined) {
    return everything(configOrOutputChange)
  }
  if (changed.length === 0 && removed.length === 0) {
    return { kind: 'skip', reason: 'nothing it reads changed', removedFiles: [] }
  }
  if (isWhole) {
    return everything(
      changed.length > 0
        ? `${andMore(changed)} changed`
        : `${andMore(removed)} ${removed.length > 1 ? 'are' : 'is'} gone`
    )
  }
  if (changed.length === 0) {
    return { kind: 'skip', reason: `nothing to run: ${count(removed)} removed`, removedFiles: removed }
  }
  const reason = `${count(changed)} ${isRelated ? 'changed or import a change' : 'changed'}${
    removed.length > 0 ? `, ${removed.length} removed` : ''
  }`
  return run(reason, 'changed', changed, changed.length === inputs.length, changed, removed)
}

/**
 * The input files that are new or changed against the record, and the recorded ones that are gone, of those that count.
 * What is compared, per input file, is its hash, or for a related task the fingerprint of its closure.
 */
function changesOf(
  { entry, files, importGraph }: DecideTaskInput,
  inputs: readonly string[],
  readNow: Record<string, string>,
  isRelated: boolean,
  isCounted: (file: string) => boolean
): { changed: string[]; removed: string[] } {
  const now = isRelated
    ? closureFingerprints(inputs, (file) => hashOf(readNow, file), importGraph!)
    : files.inputFileHashes
  const recorded = entry?.inputFileHashes ?? {}
  return {
    changed: inputs.filter((file) => isCounted(file) && hashOf(now, file) !== hashOf(recorded, file)),
    removed: Object.keys(recorded)
      .filter((file) => isCounted(file) && hashOf(now, file) === undefined)
      .sort(),
  }
}

/** Rules 5 and 6: why a config file or a recorded output file means everything; undefined when none does. */
function configOrOutputChangeOf(
  entry: TaskRecordEntry,
  files: TaskFilesNow,
  readNow: Record<string, string>,
  importGraph: ImportGraph | undefined
): string | undefined {
  const configNow = configFileKeys(
    Object.keys(files.configFileHashes),
    (file) => hashOf(readNow, file),
    importGraph
  )
  const configFiles = [...new Set([...Object.keys(entry.configFileHashes), ...Object.keys(configNow)])]
  for (const file of configFiles.sort()) {
    const was = hashOf(entry.configFileHashes, file)
    const now = hashOf(configNow, file)
    if (was !== now) {
      return `config file ${file} ${was === undefined ? 'is new' : now === undefined ? 'is gone' : 'changed'}`
    }
  }
  const isRead = (file: string) =>
    hashOf(readNow, file) !== undefined || hashOf(entry.inputFileHashes, file) !== undefined
  for (const file of Object.keys(entry.outputFileHashes).sort()) {
    const now = hashOf(files.outputFileHashes, file)
    if (!isRead(file) && now !== hashOf(entry.outputFileHashes, file)) {
      return `output file ${file} ${now === undefined ? 'is gone' : 'changed'}`
    }
  }
  return undefined
}

function run(
  reason: string,
  scope: 'everything' | 'changed',
  files: readonly string[],
  isEverything: boolean,
  changedFiles: readonly string[],
  removedFiles: readonly string[]
): TaskDecision {
  return { kind: 'run', reason, scope, files, isEverything, changedFiles, removedFiles }
}

/** `3 files`, `1 file`. */
function count(files: readonly string[]): string {
  return `${files.length} file${files.length === 1 ? '' : 's'}`
}

/** The first file, and how many more: `src/a.ts and 2 more`. */
function andMore(files: readonly string[]): string {
  return files.length > 1 ? `${files[0]} and ${files.length - 1} more` : files[0]
}
