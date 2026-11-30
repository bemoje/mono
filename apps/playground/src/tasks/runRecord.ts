import type { PlainData } from './plainData'
/**
 * The run record (design 7.1): a JSON file in which the runner remembers, for each invocation (a task with its
 * arguments) that passed, its input hash (a hash of everything its result depends on), when it passed, the hashes of
 * the files it read and wrote, and the fingerprints of the states it read and changed; and, for each state that only
 * tasks change, the changes tasks made to it. The next run skips an invocation whose input hash, written files and
 * states are unchanged. The file is written whole after every change (to a file beside it, then renamed over it), so a
 * run that dies loses nothing that had passed.
 */
import fs from 'node:fs'
import { isPlainData } from './plainData'
import path from 'node:path'

/**
 * What the run record keeps of one invocation's last pass. When the run record is read, an entry that does not have
 * this shape is dropped, so that invocation simply runs again.
 */
export interface PassedRunEntry {
  /**
   * Its input hash then: a SHA-256 hash of its task, arguments and files, the fingerprints of the states it reads and
   * of the whole repository when it reads that, and the input hashes of what it depends on.
   */
  readonly inputHash: string
  /** When it passed, in milliseconds since 1970 (`Date.now()`). */
  readonly passedAtMs: number
  /** The files its input hash covered, with their hashes: relative to the root, or absolute when outside it. */
  readonly inputFileHashes: Readonly<Record<string, string>>
  /** The files it wrote in that run, with their hashes: relative to the root, or absolute when outside it. */
  readonly outputFileHashes: Readonly<Record<string, string>>
  /** The states with a fingerprint that it read, by name, with the fingerprint its input hash covered. */
  readonly readStateFingerprints: Readonly<Record<string, string>>
  /** The states with a fingerprint that it changed, by name, with the fingerprint it left them with. */
  readonly changedStateFingerprints: Readonly<Record<string, string>>
}

/** One change of a state that only tasks change, as the run record keeps it. */
export interface StateChangeRecord {
  /**
   * When the task that changed it passed, in milliseconds since 1970; or, kept from its start until its pass replaces
   * it, when it started, with nothing reported: a task that failed, was stopped or whose process was ended may have
   * changed the state half way.
   */
  readonly changedAtMs: number
  /** That task's invocation, as the plan shows it: `seedDatabase tenant`. */
  readonly changedBy: string
  /** What it reported of the change, in the order it reported it; empty when it reported nothing. */
  readonly reportedChanges: readonly PlainData[]
}

/**
 * The changes of one state that only tasks change, newest last. Only the newest are kept; `hasDroppedOlderChanges`
 * says that older ones were dropped, so that a reader whose last pass is older than every change kept runs again.
 */
export interface StateChangeLog {
  readonly changes: readonly StateChangeRecord[]
  readonly hasDroppedOlderChanges: boolean
}

/**
 * The run record file's contents: `{ "version": 3, "passedInvocations": { "<invocation id>": PassedRunEntry },
 * "stateChangeLogs": { "<state name>": StateChangeLog } }`, an invocation's id being its task's file (in one form:
 * `taskFileIdentity`, ./discover.ts), `#` and the export's name, a space and its arguments as JSON. It is checked when
 * it is read: a file that is missing, cannot be parsed or is of another version counts as empty, so everything runs
 * again.
 */
export interface RunRecord {
  /** Each invocation's last pass, by the invocation's id. */
  readonly passedInvocations: Readonly<Record<string, PassedRunEntry>>
  /** The changes tasks made to each state that only tasks change, by the state's name. */
  readonly stateChangeLogs: Readonly<Record<string, StateChangeLog>>
}

const RUN_RECORD_VERSION = 3

/** How many changes of one state the run record keeps. */
export const KEPT_STATE_CHANGE_COUNT = 50

const EMPTY_RUN_RECORD: RunRecord = { passedInvocations: {}, stateChangeLogs: {} }

const isStringMap = (value: unknown): value is Record<string, string> =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  Object.values(value).every((one) => typeof one === 'string')

function parsePassedRunEntry(value: unknown): PassedRunEntry | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined
  }
  const inputHash: unknown = Reflect.get(value, 'inputHash')
  const passedAtMs: unknown = Reflect.get(value, 'passedAtMs')
  const inputFileHashes: unknown = Reflect.get(value, 'inputFileHashes')
  const outputFileHashes: unknown = Reflect.get(value, 'outputFileHashes')
  const readStateFingerprints: unknown = Reflect.get(value, 'readStateFingerprints')
  const changedStateFingerprints: unknown = Reflect.get(value, 'changedStateFingerprints')
  if (
    typeof inputHash !== 'string' ||
    typeof passedAtMs !== 'number' ||
    !isStringMap(inputFileHashes) ||
    !isStringMap(outputFileHashes) ||
    !isStringMap(readStateFingerprints) ||
    !isStringMap(changedStateFingerprints)
  ) {
    return undefined
  }
  return {
    inputHash,
    passedAtMs,
    inputFileHashes,
    outputFileHashes,
    readStateFingerprints,
    changedStateFingerprints,
  }
}

function parseStateChangeRecord(value: unknown): StateChangeRecord | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined
  }
  const changedAtMs: unknown = Reflect.get(value, 'changedAtMs')
  const changedBy: unknown = Reflect.get(value, 'changedBy')
  const reportedChanges: unknown = Reflect.get(value, 'reportedChanges')
  if (typeof changedAtMs !== 'number' || typeof changedBy !== 'string' || !Array.isArray(reportedChanges)) {
    return undefined
  }
  const reportedValues: readonly unknown[] = reportedChanges
  const plainChanges = reportedValues.filter(isPlainData)
  if (plainChanges.length !== reportedValues.length) {
    return undefined
  }
  return { changedAtMs, changedBy, reportedChanges: plainChanges }
}

function parseStateChangeLog(value: unknown): StateChangeLog | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined
  }
  const changes: unknown = Reflect.get(value, 'changes')
  const hasDroppedOlderChanges: unknown = Reflect.get(value, 'hasDroppedOlderChanges')
  if (!Array.isArray(changes) || typeof hasDroppedOlderChanges !== 'boolean') {
    return undefined
  }
  const changeValues: readonly unknown[] = changes
  const parsedChanges = changeValues.map(parseStateChangeRecord)
  const records = parsedChanges.filter((one): one is StateChangeRecord => one !== undefined)
  // A change that cannot be read is one the readers cannot be told of: counted as dropped, so they run again
  return {
    changes: records,
    hasDroppedOlderChanges: hasDroppedOlderChanges || records.length !== changeValues.length,
  }
}

/** The run record in `file`; an empty one when there is none, or it is of another version or cannot be read. */
export function readRunRecord(file: string): RunRecord {
  let parsed: unknown
  try {
    parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return EMPTY_RUN_RECORD
  }
  if (typeof parsed !== 'object' || parsed === null || Reflect.get(parsed, 'version') !== RUN_RECORD_VERSION) {
    return EMPTY_RUN_RECORD
  }
  const passedInvocations: unknown = Reflect.get(parsed, 'passedInvocations')
  const stateChangeLogs: unknown = Reflect.get(parsed, 'stateChangeLogs')
  if (typeof passedInvocations !== 'object' || passedInvocations === null) {
    return EMPTY_RUN_RECORD
  }
  const entries: Record<string, PassedRunEntry> = {}
  for (const [invocationId, value] of Object.entries(passedInvocations)) {
    const entry = parsePassedRunEntry(value)
    if (entry) {
      entries[invocationId] = entry
    }
  }
  const logs: Record<string, StateChangeLog> = {}
  if (typeof stateChangeLogs === 'object' && stateChangeLogs !== null) {
    for (const [stateName, value] of Object.entries(stateChangeLogs)) {
      // A log that cannot be read is as if every older change was dropped: the readers run again
      logs[stateName] = parseStateChangeLog(value) ?? { changes: [], hasDroppedOlderChanges: true }
    }
  }
  return { passedInvocations: entries, stateChangeLogs: logs }
}

/** Writes the run record whole: to a file beside it first, then renamed over it. */
export function writeRunRecord(file: string, runRecord: RunRecord): void {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const temporaryFile = `${file}.${process.pid}.writing`
  fs.writeFileSync(
    temporaryFile,
    `${JSON.stringify(
      {
        version: RUN_RECORD_VERSION,
        passedInvocations: runRecord.passedInvocations,
        stateChangeLogs: runRecord.stateChangeLogs,
      },
      null,
      1
    )}\n`
  )
  fs.renameSync(temporaryFile, file)
}

/** The log of a state with one more change, the oldest dropped beyond `KEPT_STATE_CHANGE_COUNT`. */
export function withStateChange(log: StateChangeLog | undefined, change: StateChangeRecord): StateChangeLog {
  const changes = [...(log?.changes ?? []), change]
  const droppedCount = Math.max(0, changes.length - KEPT_STATE_CHANGE_COUNT)
  return {
    changes: changes.slice(droppedCount),
    hasDroppedOlderChanges: (log?.hasDroppedOlderChanges ?? false) || droppedCount > 0,
  }
}
