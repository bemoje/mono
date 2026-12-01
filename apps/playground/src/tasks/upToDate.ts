import type { ActionReason } from './reasons'
import type { AnyState } from './defineState'
import type { AnyTask } from './task'
import type { Decision } from '@bemoje/queue'
import { EDGE_KINDS_REQUIRING_PASS } from './plan'
import type { Edge } from './plan'
import type { EdgeKind } from './plan'
import type { ExecuteOptions } from './execute'
import type { FilesImportedBy } from './filesImportedBy'
import type { PassedRunEntry } from './runRecord'
import type { PlanOptions } from './plan'
import type { PredictedAction } from './plan'
import type { ReportedStateChange } from './execute'
import type { RunProgress } from './execute'
import type { RunRecord } from './runRecord'
import type { RunReport } from './execute'
import type { StateChangeLog } from './runRecord'
import type { StateChangeRecord } from './runRecord'
import type { StateReading } from './defineState'
import type { TaskInvocation } from './plan'
import type { WholeRepositoryFingerprint } from './takeWholeRepositoryFingerprint'
/**
 * The up-to-date check (design 7): it decides which invocations can be skipped, from the facts each task states of
 * itself. An invocation's input hash is a hash over its task and arguments, every file its task's file imports
 * (directly or through other files), every file its `inputFiles` names, the fingerprints of the states it reads that
 * have one, the fingerprint of the whole repository when it reads that, and the input hashes of the invocations it
 * depends on. When the input hash is the same as at its last pass in the run record, the files it wrote then are
 * unchanged, the states it changed are as it left them, and no task has changed a state it reads since, it is skipped,
 * and the plan says why. A task that reads or changes a state that cannot be checked is never skipped. Where one
 * invocation writes a file that another reads, the check adds an edge between them, and says so when it finds this
 * only while the run goes.
 */
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { followRelativeImports } from './filesImportedBy'
import { formatReason } from './reasons'
import fs from 'node:fs'
import { jsonWithSortedKeys } from './plan'
import { normalizePathForComparison } from './discover'
import path from 'node:path'
import { readRunRecord } from './runRecord'
import { takeWholeRepositoryFingerprint } from './takeWholeRepositoryFingerprint'
import { taskIdentityOf } from './plan'
import { withStateChange } from './runRecord'
import { writeRunRecord } from './runRecord'

/**
 * The up-to-date check of one run: what it adds to the plan (predictions and edges), to the run (a decision at each
 * invocation's turn, and keeping the run record), and after the run (notes on files written that nothing declared).
 * The command line makes one with `checkUpToDateWithRunRecord`; a repository's runner may hand in its own.
 */
export interface UpToDateCheck {
  readonly planOptions: Pick<PlanOptions, 'predictAction' | 'findImpliedEdges'>
  readonly executeOptions: Pick<ExecuteOptions, 'decideAtTurn' | 'onPassed' | 'onFailed' | 'onInvalidated'>
  /**
   * Called when the run has ended; it returns the notes on files written while the run went that nothing declared
   * (design 7.3).
   */
  readonly checkAfterRun?: (report: RunReport) => readonly string[]
}

/** The runner flags that the up-to-date check reads. */
export interface UpToDateFlags {
  /** The folder that `inputFiles`, `outputFiles` and the run record's path are relative to. */
  readonly rootFolder: string
  /** The run record's file. */
  readonly runRecordPath: string
  /** Whether to run everything, whatever the run record says (`--force`). */
  readonly ignoreRunRecord: boolean
}

/** What `checkUpToDateWithRunRecord` may be given besides the flags. */
export interface UpToDateOptions {
  /**
   * Gives the files a task's file imports, which its input hash covers. Default: the tool's own (./filesImportedBy.ts).
   */
  readonly filesImportedBy?: FilesImportedBy
  /** Gives the current time in milliseconds since 1970, for "12 min ago". Default: `Date.now`. */
  readonly currentTimeMs?: () => number
}

/** An input hash with everything it covers. */
interface ComputedInputHash {
  readonly inputHash: string
  readonly inputFileHashes: Record<string, string>
  readonly dependencyInputHashes: readonly string[]
  /** The fingerprint of each state with a fingerprint that it reads, by the state's name. */
  readonly readStateFingerprints: Record<string, string>
  /** The fingerprint of the whole repository, for a task that reads it and when git could give one. */
  readonly wholeRepositoryFingerprint: string | undefined
}

const MISSING_FILE_HASH = 'missing'

/** What stands for a state's fingerprint in a prediction made before its turn, when no pass recorded one. */
const FINGERPRINT_NOT_TAKEN = 'not taken yet'

/** A file's hash, or `missing`. */
function hashFile(file: string): string {
  try {
    return createHash('sha256').update(fs.readFileSync(file)).digest('hex')
  } catch {
    return MISSING_FILE_HASH
  }
}

/**
 * A file as the run record and the plan name it: relative to the root when it is under it, else absolute in one form
 * (`normalizePathForComparison`: `../../..` reads badly, and a drive letter differs from shell to shell).
 */
const pathForRunRecord = (rootFolder: string, file: string) => {
  const relativePath = path.relative(rootFolder, file)
  return relativePath.startsWith('..') || path.isAbsolute(relativePath)
    ? normalizePathForComparison(file)
    : relativePath.replaceAll('\\', '/')
}
const hasGlob = (pattern: string) => /[*?[\]{}]/.test(pattern)

/**
 * The files that a list of globs names under `rootFolder`, relative to it with forward slashes; a plain path also when
 * missing.
 */
function filesMatching(rootFolder: string, patterns: readonly string[]): string[] {
  const files = new Set<string>()
  for (const pattern of patterns) {
    if (!hasGlob(pattern)) {
      files.add(pathForRunRecord(rootFolder, path.resolve(rootFolder, pattern)))
      continue
    }
    for (const match of fs.globSync(pattern, { cwd: rootFolder })) {
      const fullPath = path.resolve(rootFolder, match)
      if (fs.statSync(fullPath, { throwIfNoEntry: false })?.isFile()) {
        files.add(pathForRunRecord(rootFolder, fullPath))
      }
    }
  }
  return [...files].sort()
}

/** Whether a written glob and a read glob (or file) may name the same file. */
function mayNameSameFile(written: string, read: string): boolean {
  return written === read || path.matchesGlob(written, read) || path.matchesGlob(read, written)
}

/** The task's file as a path. */
const taskFilePath = (invocation: TaskInvocation) =>
  invocation.task.fileUrl.startsWith('file:') ? fileURLToPath(invocation.task.fileUrl) : invocation.task.fileUrl

/** The states of a kind that a task reads. */
const readingsOfKind = (task: AnyTask, kind: AnyState['kind']): StateReading[] =>
  task.readsState.filter((reading) => reading.state.kind === kind)

/** The first state of a task that cannot be checked, as the reason it then always runs. */
function describeStateThatCannotBeChecked(task: AnyTask): ActionReason | undefined {
  const read = task.readsState.find((reading) => reading.state.kind === 'cannotBeChecked')
  if (read) {
    return { kind: 'stateCannotBeChecked', stateName: read.state.name, access: 'reads' }
  }
  const changed = task.changesState.find((state) => state.kind === 'cannotBeChecked')
  if (changed) {
    return { kind: 'stateCannotBeChecked', stateName: changed.name, access: 'changes' }
  }
  return undefined
}

/** A state's fingerprint now; what it throws becomes the failure of the invocation whose turn it is, naming the state. */
async function takeFingerprintOf(state: AnyState): Promise<string> {
  if (!state.takeFingerprint) {
    return FINGERPRINT_NOT_TAKEN
  }
  try {
    return await state.takeFingerprint()
  } catch (error) {
    throw new Error(
      `the fingerprint of the state ${state.name} could not be taken: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error }
    )
  }
}

/** The fingerprints now of the given states with a fingerprint, by name. */
async function takeFingerprints(states: readonly AnyState[]): Promise<Record<string, string>> {
  const fingerprints: Record<string, string> = {}
  for (const state of states) {
    if (state.kind === 'withFingerprint') {
      fingerprints[state.name] = await takeFingerprintOf(state)
    }
  }
  return fingerprints
}

/**
 * Makes the up-to-date check of one run of the command line, which reads the run record at `flags.runRecordPath` and
 * writes it after every invocation that passes, fails or is invalidated.
 */
export function checkUpToDateWithRunRecord(flags: UpToDateFlags, options: UpToDateOptions = {}): UpToDateCheck {
  const { rootFolder } = flags
  const filesImportedBy = options.filesImportedBy ?? followRelativeImports()
  const currentTimeMs = options.currentTimeMs ?? Date.now
  let runRecord: RunRecord = readRunRecord(flags.runRecordPath)
  const lateReaderNotes: string[] = []
  /** The input hashes as computed at each invocation's turn in this run, with what they covered. */
  const inputHashesAtTurn = new Map<string, ComputedInputHash>()
  /** When each invocation last started, to tell what it wrote from what was there. */
  const startedAtMsById = new Map<string, number>()
  /** When each invocation that changes a state that only tasks change started, as its change was first kept. */
  const changeStartedAtMsById = new Map<string, number>()
  let dependenciesOf: (invocation: TaskInvocation) => readonly TaskInvocation[] = () => []
  /**
   * The whole repository's fingerprint as last taken: taken when first asked, and again after a task that writes files
   * (`outputFiles`) has passed, not once per task.
   */
  let wholeRepository: WholeRepositoryFingerprint | undefined
  /** The fingerprint of the whole repository now, its run record left out: the runner writes it after every pass. */
  const takeRepositoryFingerprint = () => takeWholeRepositoryFingerprint(rootFolder, [flags.runRecordPath])
  const wholeRepositoryNow = (): WholeRepositoryFingerprint => (wholeRepository ??= takeRepositoryFingerprint())

  /**
   * The files an invocation's input hash covers: what its task's file imports, and what its `inputFiles` names. Of the
   * imports, what it reaches only through the task file of a task it depends on is left out: a group imports its
   * members' task files only to name them in `dependsOn`, and each member's input hash, which is in the group's, covers
   * them already. Leaving them out is safe also for a repository's own `filesImportedBy`, which gives every file at
   * once and so cannot stop at a task file: what is left out is what that dependency's task file reaches, and that
   * dependency's input hash, in this one's, covers every such file, even one this task file also reaches by a way of
   * its own. Only the task files of its dependencies count, not those of a hook, whose input hash is not in this one's.
   */
  const inputFilesOf = (invocation: TaskInvocation): string[] => {
    const ownTaskFile = taskFilePath(invocation)
    const coveredByDependencies = new Set(
      dependenciesOf(invocation)
        .map(taskFilePath)
        .filter((dependencyTaskFile) => dependencyTaskFile !== ownTaskFile)
        .flatMap((dependencyTaskFile) => filesImportedBy(dependencyTaskFile))
        .map((file) => pathForRunRecord(rootFolder, file))
    )
    const ownTaskFileForRunRecord = pathForRunRecord(rootFolder, ownTaskFile)
    const imported = filesImportedBy(ownTaskFile)
      .map((file) => pathForRunRecord(rootFolder, file))
      .filter((file) => file === ownTaskFileForRunRecord || !coveredByDependencies.has(file))
    return [...new Set([...imported, ...filesMatching(rootFolder, invocation.typedInvocation.inputFiles)])].sort()
  }

  /**
   * The fingerprints of the states it reads as its last pass recorded them, for a prediction before its turn, when they
   * have not been taken: whether they still hold is found at its turn.
   */
  const recordedReadStateFingerprints = (invocation: TaskInvocation): Record<string, string> => {
    const entry = runRecord.passedInvocations[invocation.invocationId]
    const fingerprints: Record<string, string> = {}
    for (const { state } of readingsOfKind(invocation.task, 'withFingerprint')) {
      fingerprints[state.name] = entry?.readStateFingerprints[state.name] ?? FINGERPRINT_NOT_TAKEN
    }
    return fingerprints
  }

  /**
   * The input hash of an invocation now, with what it covers, over the fingerprints of the states it reads as given
   * (taken at its turn), or else as its last pass recorded them. The input hashes of its dependencies are taken as they
   * were computed at their turn, or computed now when their turn has not come.
   */
  const computeInputHash = (
    invocation: TaskInvocation,
    readStateFingerprints: Record<string, string> = recordedReadStateFingerprints(invocation),
    visited: ReadonlySet<string> = new Set()
  ): ComputedInputHash => {
    const inputFileHashes: Record<string, string> = {}
    for (const file of inputFilesOf(invocation)) {
      inputFileHashes[file] = hashFile(path.resolve(rootFolder, file))
    }
    const dependencyInputHashes = dependenciesOf(invocation)
      .filter((dependency) => !visited.has(dependency.invocationId))
      .map(
        (dependency) =>
          inputHashesAtTurn.get(dependency.invocationId)?.inputHash ??
          computeInputHash(dependency, undefined, new Set([...visited, invocation.invocationId])).inputHash
      )
      .sort()
    const repository = invocation.task.readsWholeRepository ? wholeRepositoryNow() : undefined
    const parts = {
      inputFileHashes,
      dependencyInputHashes,
      readStateFingerprints,
      wholeRepositoryFingerprint: repository && 'fingerprint' in repository ? repository.fingerprint : undefined,
    }
    return { inputHash: hashInputs(invocation, parts), ...parts }
  }

  /** The input hash of an invocation over what it covers. */
  const hashInputs = (invocation: TaskInvocation, parts: Omit<ComputedInputHash, 'inputHash'>): string =>
    createHash('sha256')
      .update(
        jsonWithSortedKeys({
          task: taskIdentityOf(invocation.task),
          taskArguments: invocation.taskArguments,
          inputFileHashes: parts.inputFileHashes,
          dependencyInputHashes: parts.dependencyInputHashes,
          readStateFingerprints: parts.readStateFingerprints,
          wholeRepositoryFingerprint: parts.wholeRepositoryFingerprint ?? null,
        })
      )
      .digest('hex')

  /**
   * The input hash at an invocation's turn with what it changed itself in this run taken as it left it, so that its
   * own change does not make it run again: the input files it rewrote (declared in both `inputFiles` and
   * `outputFiles`: a formatter), the states it reads and changes (a seed that reads what it writes), and, for a task
   * that reads the whole repository and writes files, the repository after its pass. A change to anything else during
   * the run still counts.
   */
  const withOwnChanges = (
    invocation: TaskInvocation,
    atTurn: ComputedInputHash,
    outputFileHashes: Record<string, string>,
    changedStateFingerprints: Record<string, string>
  ): ComputedInputHash => {
    const rewritten = Object.keys(outputFileHashes).filter((file) => Object.hasOwn(atTurn.inputFileHashes, file))
    const ownStates = Object.keys(changedStateFingerprints).filter((name) =>
      Object.hasOwn(atTurn.readStateFingerprints, name)
    )
    const hasRewrittenRepository =
      invocation.task.readsWholeRepository && invocation.typedInvocation.outputFiles.length > 0
    if (!rewritten.length && !ownStates.length && !hasRewrittenRepository) {
      return atTurn
    }
    const inputFileHashes = { ...atTurn.inputFileHashes }
    for (const file of rewritten) {
      inputFileHashes[file] = outputFileHashes[file] ?? MISSING_FILE_HASH
    }
    const readStateFingerprints = { ...atTurn.readStateFingerprints }
    for (const name of ownStates) {
      readStateFingerprints[name] = changedStateFingerprints[name] ?? FINGERPRINT_NOT_TAKEN
    }
    const repository = hasRewrittenRepository ? takeRepositoryFingerprint() : undefined
    const parts = {
      inputFileHashes,
      dependencyInputHashes: atTurn.dependencyInputHashes,
      readStateFingerprints,
      wholeRepositoryFingerprint:
        repository && 'fingerprint' in repository ? repository.fingerprint : atTurn.wholeRepositoryFingerprint,
    }
    return { inputHash: hashInputs(invocation, parts), ...parts }
  }

  /**
   * Why the input hash differs from the last pass's: the first file that changed, else the first state, else the whole
   * repository, else a dependency.
   */
  const describeInputHashChange = (entry: PassedRunEntry, computed: ComputedInputHash): ActionReason => {
    const { inputFileHashes } = computed
    const changedFiles = [...new Set([...Object.keys(entry.inputFileHashes), ...Object.keys(inputFileHashes)])]
      .filter((file) => entry.inputFileHashes[file] !== inputFileHashes[file])
      .sort()
    const firstChangedFile = changedFiles[0]
    if (firstChangedFile !== undefined) {
      return {
        kind: 'inputFileChanged',
        filePath: firstChangedFile,
        otherChangedFileCount: changedFiles.length - 1,
      }
    }
    const changedState = Object.keys(computed.readStateFingerprints)
      .sort()
      .find((name) => entry.readStateFingerprints[name] !== computed.readStateFingerprints[name])
    if (changedState !== undefined) {
      return { kind: 'stateChanged', stateName: changedState }
    }
    if (computed.wholeRepositoryFingerprint !== undefined) {
      return { kind: 'repositoryChanged' }
    }
    return { kind: 'dependencyChanged' }
  }

  /** The first file it wrote at its last pass that is now gone or changed. */
  const findChangedOutputFile = (entry: PassedRunEntry): string | undefined =>
    Object.entries(entry.outputFileHashes).find(
      ([file, hash]) => hashFile(path.resolve(rootFolder, file)) !== hash
    )?.[0]

  /** The first state with a fingerprint that it changed at its last pass and that no longer has the one it left. */
  const findStateNotAsLeft = (
    entry: PassedRunEntry,
    changedStateFingerprintsNow: Readonly<Record<string, string>>
  ): string | undefined =>
    Object.keys(entry.changedStateFingerprints)
      .sort()
      .find(
        (name) =>
          Object.hasOwn(changedStateFingerprintsNow, name) &&
          changedStateFingerprintsNow[name] !== entry.changedStateFingerprints[name]
      )

  /**
   * Of the states it reads that only tasks change, the first change since its last pass that matters to it, as the
   * reason it runs; and whether changes since were judged not to matter.
   */
  const findRelevantStateChange = (
    invocation: TaskInvocation,
    entry: PassedRunEntry
  ): { relevantChange: ActionReason | undefined; hasIrrelevantChanges: boolean } => {
    let hasIrrelevantChanges = false
    for (const reading of readingsOfKind(invocation.task, 'changedOnlyByTasks')) {
      const { name } = reading.state
      const log = runRecord.stateChangeLogs[name]
      if (!log) {
        continue
      }
      const oldestKept = log.changes[0]
      if (log.hasDroppedOlderChanges && (oldestKept === undefined || oldestKept.changedAtMs > entry.passedAtMs)) {
        return { relevantChange: { kind: 'stateChangedMoreThanRecorded', stateName: name }, hasIrrelevantChanges }
      }
      const isRelevant = (change: StateChangeRecord) =>
        change.reportedChanges.length === 0 ||
        reading.isReportedChangeRelevant === undefined ||
        change.reportedChanges.some((reported) => reading.isReportedChangeRelevant?.(reported) ?? true)
      const changesSince = log.changes.filter((change) => change.changedAtMs > entry.passedAtMs)
      const relevant = changesSince.find(isRelevant)
      if (relevant) {
        return {
          relevantChange: { kind: 'stateChanged', stateName: name, changedBy: relevant.changedBy },
          hasIrrelevantChanges,
        }
      }
      if (changesSince.length) {
        hasIrrelevantChanges = true
      }
    }
    return { relevantChange: undefined, hasIrrelevantChanges }
  }

  /**
   * What the run record says will happen to an invocation whose turn comes now, and why. At its turn it is given the
   * fingerprints, taken then, of the states it changes; before its turn (the plan) they are not taken, and a state with
   * a fingerprint makes a skip a `maybe`.
   */
  const predictFromRunRecord = (
    invocation: TaskInvocation,
    computed: ComputedInputHash,
    changedStateFingerprintsAtTurn?: Readonly<Record<string, string>>
  ): PredictedAction => {
    if (flags.ignoreRunRecord) {
      return { action: 'run', reason: { kind: 'forced' } }
    }
    const { task } = invocation
    const stateThatCannotBeChecked = describeStateThatCannotBeChecked(task)
    if (stateThatCannotBeChecked) {
      return { action: 'run', reason: stateThatCannotBeChecked }
    }
    if (task.readsWholeRepository) {
      const repository = wholeRepositoryNow()
      if ('whyUnavailable' in repository) {
        return {
          action: 'run',
          reason: { kind: 'repositoryCannotBeChecked', whyUnavailable: repository.whyUnavailable },
        }
      }
    }
    const entry = runRecord.passedInvocations[invocation.invocationId]
    if (!entry) {
      return { action: 'run', reason: { kind: 'neverPassed' } }
    }
    if (entry.inputHash !== computed.inputHash) {
      return { action: 'run', reason: describeInputHashChange(entry, computed) }
    }
    const changedOutputFile = findChangedOutputFile(entry)
    if (changedOutputFile) {
      return { action: 'run', reason: { kind: 'outputFileChanged', filePath: changedOutputFile } }
    }
    if (changedStateFingerprintsAtTurn) {
      const stateNotAsLeft = findStateNotAsLeft(entry, changedStateFingerprintsAtTurn)
      if (stateNotAsLeft) {
        return { action: 'run', reason: { kind: 'stateChanged', stateName: stateNotAsLeft } }
      }
    }
    const { relevantChange, hasIrrelevantChanges } = findRelevantStateChange(invocation, entry)
    if (relevantChange) {
      return { action: 'run', reason: relevantChange }
    }
    const unchanged: ActionReason = {
      kind: 'unchanged',
      passedAtMs: entry.passedAtMs,
      checkedAtMs: currentTimeMs(),
      hasIrrelevantStateChanges: hasIrrelevantChanges,
    }
    if (!changedStateFingerprintsAtTurn) {
      const statesToLookAt = [
        ...readingsOfKind(task, 'withFingerprint').map((reading) => reading.state),
        ...task.changesState.filter((state) => state.kind === 'withFingerprint'),
      ].map((state) => state.name)
      if (statesToLookAt.length) {
        return {
          action: 'maybe',
          reason: unchanged,
          decidedAtTurnBecause: { kind: 'fingerprintsTakenAtTurn', stateNames: [...new Set(statesToLookAt)] },
        }
      }
    }
    return { action: 'skipped', reason: unchanged }
  }

  const saveRunRecord = () => writeRunRecord(flags.runRecordPath, runRecord)
  const dropFromRunRecord = (invocationIds: readonly string[]) => {
    const passedInvocations = { ...runRecord.passedInvocations }
    let isChanged = false
    for (const invocationId of invocationIds) {
      if (Object.hasOwn(passedInvocations, invocationId)) {
        delete passedInvocations[invocationId]
        isChanged = true
      }
    }
    if (isChanged) {
      runRecord = { ...runRecord, passedInvocations }
      saveRunRecord()
    }
  }

  /** What an invocation wrote in this run: the files its `outputFiles` names that changed since it started. */
  const outputFilesWrittenInThisRun = (invocation: TaskInvocation): Record<string, string> => {
    const startedAtMs = startedAtMsById.get(invocation.invocationId) ?? 0
    const outputFileHashes: Record<string, string> = {}
    for (const file of filesMatching(rootFolder, invocation.typedInvocation.outputFiles)) {
      const fullPath = path.resolve(rootFolder, file)
      const stat = fs.statSync(fullPath, { throwIfNoEntry: false })
      if (stat && stat.mtimeMs >= startedAtMs - 5) {
        outputFileHashes[file] = hashFile(fullPath)
      }
    }
    return outputFileHashes
  }

  /**
   * Invalidates the invocations that passed before `writer` in this run, with no edge after it, and that read a file
   * which changed since their turn: `writer` must have written it.
   */
  const invalidateLateReaders = (writer: TaskInvocation, run: RunProgress) => {
    for (const reader of run.passedInvocations()) {
      if (reader.invocationId === writer.invocationId || run.isOrderedBefore(writer, reader)) {
        continue
      }
      const readerAtTurn = inputHashesAtTurn.get(reader.invocationId)
      if (!readerAtTurn) {
        continue
      }
      const changedFile = Object.entries(readerAtTurn.inputFileHashes).find(
        ([file, hash]) => hashFile(path.resolve(rootFolder, file)) !== hash
      )
      if (!changedFile) {
        continue
      }
      const [file] = changedFile
      lateReaderNotes.push(
        `${writer.displayName} wrote ${file}, which ${reader.displayName} reads, and nothing ordered them: declare it in the outputFiles of ${writer.task.name} and the inputFiles of ${reader.task.name}; ${reader.displayName} was invalidated and runs again`
      )
      run.invalidate(
        reader,
        formatReason({
          kind: 'inputFileChanged',
          filePath: file,
          otherChangedFileCount: 0,
          writtenBy: writer.displayName,
        })
      )
    }
  }

  /** The states that only tasks change that an invocation's task changes. */
  const statesChangedOnlyByTasksOf = (invocation: TaskInvocation): AnyState[] =>
    invocation.task.changesState.filter((state) => state.kind === 'changedOnlyByTasks')

  /**
   * Keeps in the run record that an invocation which changes a state that only tasks change has started: a change of
   * each such state with nothing reported, so that a task that reads it runs, and no pass of its own. A task that fails,
   * is stopped, or whose process is ended may have changed the state half way: its readers then run, and so does it.
   * Its pass puts the change it reported in place of this one.
   */
  const recordChangeStarted = (invocation: TaskInvocation) => {
    const states = statesChangedOnlyByTasksOf(invocation)
    if (!states.length) {
      return
    }
    const startedAtMs = currentTimeMs()
    changeStartedAtMsById.set(invocation.invocationId, startedAtMs)
    const stateChangeLogs = { ...runRecord.stateChangeLogs }
    for (const state of states) {
      stateChangeLogs[state.name] = withStateChange(stateChangeLogs[state.name], {
        changedAtMs: startedAtMs,
        changedBy: invocation.displayName,
        reportedChanges: [],
      })
    }
    const passedInvocations = { ...runRecord.passedInvocations }
    delete passedInvocations[invocation.invocationId]
    runRecord = { passedInvocations, stateChangeLogs }
    saveRunRecord()
  }

  /** The log of a state without the change that `recordChangeStarted` kept for an invocation, which its pass replaces. */
  const withoutStartedChange = (
    log: StateChangeLog | undefined,
    invocation: TaskInvocation
  ): StateChangeLog | undefined => {
    const startedAtMs = changeStartedAtMsById.get(invocation.invocationId)
    if (!log || startedAtMs === undefined) {
      return log
    }
    return {
      ...log,
      changes: log.changes.filter(
        (change) =>
          change.changedAtMs !== startedAtMs ||
          change.changedBy !== invocation.displayName ||
          change.reportedChanges.length > 0
      ),
    }
  }

  /** Keeps the pass of an invocation in the run record, with the changes it made to the states that only tasks change. */
  const recordPass = (
    invocation: TaskInvocation,
    computed: ComputedInputHash,
    outputFileHashes: Record<string, string>,
    changedStateFingerprints: Record<string, string>,
    reportedStateChanges: readonly ReportedStateChange[]
  ) => {
    const passedAtMs = currentTimeMs()
    const stateChangeLogs = { ...runRecord.stateChangeLogs }
    for (const state of statesChangedOnlyByTasksOf(invocation)) {
      const log = withoutStartedChange(stateChangeLogs[state.name], invocation)
      stateChangeLogs[state.name] = withStateChange(log, {
        changedAtMs: passedAtMs,
        changedBy: invocation.displayName,
        reportedChanges: reportedStateChanges
          .filter((report) => report.stateName === state.name)
          .map((report) => report.reportedChange),
      })
    }
    changeStartedAtMsById.delete(invocation.invocationId)
    runRecord = {
      passedInvocations: {
        ...runRecord.passedInvocations,
        [invocation.invocationId]: {
          inputHash: computed.inputHash,
          passedAtMs,
          inputFileHashes: computed.inputFileHashes,
          outputFileHashes,
          readStateFingerprints: computed.readStateFingerprints,
          changedStateFingerprints,
        },
      },
      stateChangeLogs,
    }
    saveRunRecord()
  }

  /** The edges from each invocation that writes files to each that reads the whole repository. */
  const findWholeRepositoryEdges = (invocations: readonly TaskInvocation[], declared: readonly Edge[]): Edge[] => {
    const edges: Edge[] = []
    for (const reader of invocations) {
      if (!reader.task.readsWholeRepository) {
        continue
      }
      for (const writer of invocations) {
        if (writer.task === reader.task || !writer.typedInvocation.outputFiles.length) {
          continue
        }
        // Two tasks that both read the whole repository and write files (two fixers) are not ordered by it: each
        // would have to come first. A fixer still comes before a check over everything that writes nothing
        if (writer.task.readsWholeRepository && reader.typedInvocation.outputFiles.length) {
          continue
        }
        if (isBeforeThroughDeclaredEdges(declared, writer.invocationId, reader.invocationId)) {
          continue
        }
        // Declared to come after the reader (a build that needs the lint to have passed): the declaration stands, and
        // what the writer changes is in the reader's fingerprint at its next run
        if (isBeforeThroughDeclaredEdges(declared, reader.invocationId, writer.invocationId)) {
          continue
        }
        edges.push({
          firstInvocationId: writer.invocationId,
          thenInvocationId: reader.invocationId,
          edgeKind: 'writesWhatItReads',
          declaredBy: reader.displayName,
          explanation: 'the whole repository',
        })
      }
    }
    return edges
  }

  return {
    planOptions: {
      findImpliedEdges: (invocations, declared) => {
        const invocationsById = new Map(invocations.map((invocation) => [invocation.invocationId, invocation]))
        dependenciesOf = (invocation) =>
          declared
            .filter((edge) => edge.thenInvocationId === invocation.invocationId && edge.edgeKind === 'dependsOn')
            .flatMap((edge) => invocationsById.get(edge.firstInvocationId) ?? [])
        const edges: Edge[] = []
        const impliedEdgeNotes: string[] = []
        for (const writer of invocations) {
          const writtenFiles = writer.typedInvocation.outputFiles
          if (!writtenFiles.length) {
            continue
          }
          for (const reader of invocations) {
            if (reader.task === writer.task || taskIdentityOf(reader.task) === taskIdentityOf(writer.task)) {
              continue
            }
            const reads = [...reader.typedInvocation.inputFiles, ...inputFilesOf(reader)]
            const matchingPatterns = writtenFiles.flatMap((written) =>
              reads.filter((read) => mayNameSameFile(written, read)).map((read) => [written, read])
            )
            const firstMatch = matchingPatterns[0]
            if (!firstMatch) {
              continue
            }
            // Ordered already by what the tasks declare, directly or through other invocations: no edge, no note. A
            // note is for an order the runner had to add because nobody declared it
            if (isBeforeThroughDeclaredEdges(declared, writer.invocationId, reader.invocationId)) {
              continue
            }
            const explanation =
              firstMatch[0] === firstMatch[1] ? firstMatch[0] : `${firstMatch[0]}, read as ${firstMatch[1]}`
            edges.push({
              firstInvocationId: writer.invocationId,
              thenInvocationId: reader.invocationId,
              edgeKind: 'writesWhatItReads',
              declaredBy: reader.displayName,
              explanation,
            })
            // Ordered already by a hook, which does not wait for a pass: the edge makes the reader wait for the writer
            // to pass and the plan say maybe, but the runner put nothing in an order nobody declared
            if (!isBeforeThroughDeclaredEdges(declared, writer.invocationId, reader.invocationId, () => true)) {
              impliedEdgeNotes.push(
                `${reader.displayName} reads what ${writer.displayName} writes (${explanation}): the runner put it after it`
              )
            }
          }
        }
        edges.push(...findWholeRepositoryEdges(invocations, [...declared, ...edges]))
        return { edges, notes: impliedEdgeNotes }
      },
      predictAction: (invocation, plannedBefore) => {
        const predicted = predictFromRunRecord(invocation, computeInputHash(invocation))
        if (predicted.action !== 'skipped') {
          return predicted
        }
        const runsFirst = dependenciesOf(invocation).find(
          (dependency) => plannedBefore.get(dependency.invocationId)?.action !== 'skipped'
        )
        if (runsFirst) {
          return {
            action: 'maybe',
            reason: predicted.reason,
            decidedAtTurnBecause: {
              kind: 'earlierInvocationMayRun',
              displayName: runsFirst.displayName,
              edgeKind: 'dependsOn',
            },
          }
        }
        return predicted
      },
    },
    executeOptions: {
      decideAtTurn: async (invocation): Promise<Decision> => {
        startedAtMsById.set(invocation.invocationId, Date.now())
        const { task } = invocation
        const readStateFingerprints = await takeFingerprints(
          readingsOfKind(task, 'withFingerprint').map((reading) => reading.state)
        )
        const changedStateFingerprints = await takeFingerprints(task.changesState)
        const computed = computeInputHash(invocation, readStateFingerprints)
        inputHashesAtTurn.set(invocation.invocationId, computed)
        const predicted = predictFromRunRecord(invocation, computed, changedStateFingerprints)
        // The queue keeps a reason as text: it is given the short text the plan prints
        const reasonText = formatReason(predicted.reason, predicted.decidedAtTurnBecause)
        if (predicted.action === 'skipped') {
          return { skipReason: reasonText }
        }
        recordChangeStarted(invocation)
        return { shouldRun: true, runReason: reasonText }
      },
      onPassed: async (invocation, _result, run, reportedStateChanges) => {
        const { task } = invocation
        const outputFileHashes = outputFilesWrittenInThisRun(invocation)
        const atTurn =
          inputHashesAtTurn.get(invocation.invocationId) ??
          computeInputHash(
            invocation,
            await takeFingerprints(readingsOfKind(task, 'withFingerprint').map((reading) => reading.state))
          )
        // Taken after its pass: the fingerprints it leaves the states it changed with
        const changedStateFingerprints = await takeFingerprints(task.changesState)
        if (invocation.typedInvocation.outputFiles.length) {
          wholeRepository = undefined
        }
        const computed = withOwnChanges(invocation, atTurn, outputFileHashes, changedStateFingerprints)
        // Its own changes are no change by another task for invalidateLateReaders, nor for those that depend on it
        inputHashesAtTurn.set(invocation.invocationId, computed)
        recordPass(invocation, computed, outputFileHashes, changedStateFingerprints, reportedStateChanges)
        invalidateLateReaders(invocation, run)
      },
      onFailed: (invocation) => dropFromRunRecord([invocation.invocationId]),
      onInvalidated: (invocations) => {
        for (const invocation of invocations) {
          inputHashesAtTurn.delete(invocation.invocationId)
          // Invalidated, it runs without a decision at its turn: what it writes from now on counts as its own
          startedAtMsById.set(invocation.invocationId, Date.now())
        }
        dropFromRunRecord(invocations.map((invocation) => invocation.invocationId))
        for (const invocation of invocations) {
          recordChangeStarted(invocation)
        }
      },
    },
    checkAfterRun: () => lateReaderNotes.splice(0),
  }
}

/**
 * Whether `laterInvocationId` waits for `earlierInvocationId` through edges whose kind `isCounted` says yes of (by
 * default those after which the second runs only when the first has passed, `EDGE_KINDS_REQUIRING_PASS`), directly or
 * through other invocations.
 */
function isBeforeThroughDeclaredEdges(
  edges: readonly Edge[],
  earlierInvocationId: string,
  laterInvocationId: string,
  isCounted: (edgeKind: EdgeKind) => boolean = (edgeKind) => EDGE_KINDS_REQUIRING_PASS.has(edgeKind)
): boolean {
  const toVisit = [laterInvocationId]
  const visited = new Set(toVisit)
  for (let next = toVisit.pop(); next !== undefined; next = toVisit.pop()) {
    for (const edge of edges) {
      if (edge.thenInvocationId !== next || !isCounted(edge.edgeKind)) {
        continue
      }
      if (edge.firstInvocationId === earlierInvocationId) {
        return true
      }
      if (!visited.has(edge.firstInvocationId)) {
        visited.add(edge.firstInvocationId)
        toVisit.push(edge.firstInvocationId)
      }
    }
  }
  return false
}
