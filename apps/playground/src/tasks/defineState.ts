import type { PlainData } from './plainData'
/**
 * A piece of state: something a task reads or changes that is not a file, such as a table of a local database, a cache
 * folder that only tasks touch, or what a web service publishes. It is defined in a file of its own, which the task
 * that changes it and the task that reads it both import, so that neither task imports the other and the compiler
 * holds the two sides together. Where it is defined, it says which of three kinds it is, because that is a fact about
 * the state and not about a task:
 *
 * 1. With a fingerprint: the runner can look at it. The fingerprint is a short text that differs when the state
 *    differs (a seed record, a version number, the newest row's time).
 * 2. Changed only by this repository's tasks: the runner cannot look at it, but it knows every change, because only
 *    tasks make them.
 * 3. Neither, the default: anything may change it and nothing can tell (the internet, a production system). A task
 *    that reads or changes it is never skipped.
 *
 * A task that changes a state may say what it did with `reportStateChange` (./runningTask.ts), as plain data typed by
 * the state; a task that reads it may judge those reports with `whenChanged`. The runner's use of all this is in
 * ./upToDate.ts.
 */
import { isPlainData } from './plainData'

/**
 * The mark of a state. `Symbol.for`, so that two copies of this module (two URLs of one file) know each other's
 * states.
 */
const STATE_BRAND: unique symbol = Symbol.for('tools/tasks: a state')

/** Which of the three kinds a state is, as the runner sees it. */
export type StateKind = 'withFingerprint' | 'changedOnlyByTasks' | 'cannotBeChecked'

/**
 * What `defineState` is told of the state's kind. Given `fingerprint`, a function that gives a short text that
 * differs when the state differs, it is a state with a fingerprint; given `isChangedOnlyByTasks: true`, a state that
 * only this repository's tasks change; given nothing, a state that cannot be checked.
 */
export type StateKindDeclaration =
  | { readonly fingerprint: () => string | Promise<string>; readonly isChangedOnlyByTasks?: undefined }
  | { readonly isChangedOnlyByTasks: true; readonly fingerprint?: undefined }
  | { readonly isChangedOnlyByTasks?: false; readonly fingerprint?: undefined }

/** What every state has, whatever the type of its changes: the runner's view of a state. */
export interface AnyState {
  readonly [STATE_BRAND]: true
  /**
   * Its name, unique in a run, as the plan, the run record and a report from a worker name it: `database.users`.
   */
  readonly name: string
  readonly kind: StateKind
  /** Gives its fingerprint now; undefined for a state of another kind. */
  readonly takeFingerprint: (() => Promise<string>) | undefined
}

/**
 * A state whose changes are reported as `Change`, plain data, because a report crosses from the worker of the task
 * that changed it to the runner.
 */
export interface State<Change extends PlainData> extends AnyState {
  /**
   * Whether data reported as a change of this state is a `Change`. A report crosses from a worker as plain data; the
   * changing task's call of `reportStateChange` was checked by the compiler against this state's type, and a
   * structured clone gives plain data back as it was. This is the one place where the compiler takes that for granted;
   * what can be checked here is that it is still plain data.
   */
  readonly isChangeOfThisState: (reportedChange: PlainData) => reportedChange is Change
}

/**
 * How a task reads a state: the state, and the task's own judgement of a reported change, when it gave one with
 * `whenChanged`.
 */
export interface StateReading {
  readonly state: AnyState
  /**
   * Asked for each change of the state reported since the task's last pass: true when the change matters to the task.
   * Undefined when the task gave no judgement: then every change matters.
   */
  readonly isReportedChangeRelevant: ((reportedChange: PlainData) => boolean) | undefined
}

/**
 * Defines a state named `name` (unique in a run: two states of one name in one run are refused before anything
 * starts), of the kind `kind` says (see `StateKindDeclaration`; nothing: a state that cannot be checked). `Change` is
 * the type of what a task that changes it may report of a change, plain data.
 */
export function defineState<Change extends PlainData = undefined>(
  name: string,
  kind: StateKindDeclaration = {}
): State<Change> {
  const { fingerprint } = kind
  return {
    [STATE_BRAND]: true,
    name,
    kind: fingerprint ? 'withFingerprint' : kind.isChangedOnlyByTasks ? 'changedOnlyByTasks' : 'cannotBeChecked',
    takeFingerprint: fingerprint ? async () => fingerprint() : undefined,
    isChangeOfThisState: (reportedChange: PlainData): reportedChange is Change => isPlainData(reportedChange),
  }
}

/**
 * Reads `state` with a judgement of its reported changes: the reading task counts the state as changed for itself only
 * when `isRelevant` says yes of at least one change reported since its last pass. A task that changed the state and
 * reported nothing leaves nothing to judge: its change always counts.
 */
export function whenChanged<Change extends PlainData>(
  state: State<Change>,
  isRelevant: (reportedChange: NoInfer<Change>) => boolean
): StateReading {
  return {
    state,
    isReportedChangeRelevant: (reportedChange) =>
      state.isChangeOfThisState(reportedChange) ? isRelevant(reportedChange) : true,
  }
}

/** Whether `value` is a state (of any copy of this module). */
export function isState(value: unknown): value is AnyState {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.getOwnPropertyDescriptor(value, STATE_BRAND)?.value === true
  )
}

/** A state as a task's `readsState` may name it: alone, or with a judgement (`whenChanged`). */
export type StateReadDeclaration = AnyState | StateReading

/** The declaration of `readsState` as the runner uses it: every state with its judgement, if any. */
export function toStateReadings(declared: readonly StateReadDeclaration[]): StateReading[] {
  return declared.map((one) => (isState(one) ? { state: one, isReportedChangeRelevant: undefined } : one))
}
