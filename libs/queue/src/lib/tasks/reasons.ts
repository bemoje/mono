/**
 * The reasons the runner gives, as data with a kind, and the short text each prints. An action reason says why an
 * invocation will run or be skipped (in the plan), or why it ran or was skipped (when its turn came). A cause decided at
 * its turn says what makes a predicted skip a `maybe`. An inclusion reason says why an invocation is in the run at all,
 * and what orders it. The plan, the line said when an invocation starts or is skipped, the summary and the outcomes of
 * a call from TypeScript all say a reason with the same short text, made here; the README's table of reasons says what
 * each one means in a full sentence.
 */
import { formatAge } from './duration'

/** Why an invocation will run or be skipped, or why it ran or was skipped at its turn. */
export type ActionReason =
  /** Its input hash is the same as at its last pass, and nothing else it depends on changed: it is skipped. */
  | {
      readonly kind: 'unchanged'
      /** When its last pass was, in milliseconds since 1970, as the run record keeps it. */
      readonly passedAtMs: number
      /** When the run record was looked at for this reason, in milliseconds since 1970. */
      readonly checkedAtMs: number
      /** Whether states it reads were changed since its last pass, by changes it judged not to matter to it. */
      readonly hasIrrelevantStateChanges: boolean
    }
  /** The runner was told to run everything (`--force`). */
  | { readonly kind: 'forced' }
  /** The run record holds no pass of it: it never ran, or its last run failed or was invalidated. */
  | { readonly kind: 'neverPassed' }
  /** A file its input hash covers differs from its last pass, or was written in this run by an invocation before it. */
  | {
      readonly kind: 'inputFileChanged'
      /** The first file that changed, as the run record names it. */
      readonly filePath: string
      /** How many other files changed besides it. */
      readonly otherChangedFileCount: number
      /** The display name of the invocation that wrote it in this run, when that is known. */
      readonly writtenBy?: string
    }
  /**
   * A state it reads changed since its last pass, or a state with a fingerprint that it changed no longer has the
   * fingerprint it left.
   */
  | {
      readonly kind: 'stateChanged'
      /** The state's name. */
      readonly stateName: string
      /** The display name of the invocation that changed it, when the run record says who. */
      readonly changedBy?: string
    }
  /** A state it reads that only tasks change was changed more often since its last pass than the run record keeps. */
  | { readonly kind: 'stateChangedMoreThanRecorded'; readonly stateName: string }
  /** It reads the whole repository, and the repository's fingerprint differs from its last pass. */
  | { readonly kind: 'repositoryChanged' }
  /** Only the input hash of an invocation it depends on differs from its last pass. */
  | { readonly kind: 'dependencyChanged' }
  /** A file it wrote at its last pass is gone or changed. */
  | { readonly kind: 'outputFileChanged'; readonly filePath: string }
  /** It reads or changes a state that cannot be checked: it always runs. */
  | {
      readonly kind: 'stateCannotBeChecked'
      /** The state's name. */
      readonly stateName: string
      /** Whether its task reads the state or changes it. */
      readonly access: 'reads' | 'changes'
    }
  /** It reads the whole repository, and git cannot give the repository's fingerprint: it always runs. */
  | {
      readonly kind: 'repositoryCannotBeChecked'
      /** Why git could not give the fingerprint, as the fingerprint's maker said it. */
      readonly whyUnavailable: string
    }
  /** The run has no up-to-date check, so every invocation runs. */
  | { readonly kind: 'notChecked' }
  /** At its turn, the condition (`onlyWhen`) of every dependency that brought it into the run said no: it is skipped. */
  | {
      readonly kind: 'conditionSaidNo'
      /** The display names of the invocations that depend on it with a condition. */
      readonly dependentDisplayNames: readonly string[]
    }

/** What makes a predicted skip a `maybe`: something before its turn may change what it depends on. */
export type DecidedAtTurnCause =
  /**
   * An invocation before it will or may run, and it depends on that invocation, reads a state that invocation changes,
   * or reads a file that invocation writes.
   */
  | {
      readonly kind: 'earlierInvocationMayRun'
      /** The display name of the invocation before it that will or may run. */
      readonly displayName: string
      /**
       * The kind of the edge between the two (`EdgeKind`, ./plan.ts): it depends on that invocation, that invocation
       * changes a state it reads, or that invocation writes a file it reads.
       */
      readonly edgeKind: 'dependsOn' | 'changesStateItReads' | 'writesWhatItReads'
    }
  /** It reads or changes states with a fingerprint, and their fingerprints are taken only when its turn comes. */
  | {
      readonly kind: 'fingerprintsTakenAtTurn'
      /** The names of those states. */
      readonly stateNames: readonly string[]
    }

/** Why an invocation is in the run and what orders it, beyond being named on the command line. */
export type InclusionReason =
  /** An invocation of the run depends on it. */
  | {
      readonly kind: 'dependencyOf'
      /** The display name of the invocation that depends on it. */
      readonly displayName: string
      /** Whether the dependency holds only when its condition (`onlyWhen`) says yes at its turn. */
      readonly isConditional: boolean
    }
  /** Its task names another in `runsBefore`, so it runs before that invocation. */
  | { readonly kind: 'runsBefore'; readonly displayName: string }
  /** Its task names another in `runsAfter`, so it runs after that invocation has passed. */
  | { readonly kind: 'runsAfter'; readonly displayName: string }
  /** Its task names another in `runsAfterEvenOnFailure`, so it runs after that invocation ends, however it ends. */
  | { readonly kind: 'runsAfterEvenOnFailure'; readonly displayName: string }
  /** It reads a state that an invocation of the run changes, so it runs after that invocation. */
  | {
      readonly kind: 'readsStateChangedBy'
      /** The display name of the invocation that changes the state. */
      readonly displayName: string
      /** The state's name. */
      readonly stateName: string
    }
  /** It reads a file that an invocation of the run writes, so it runs after that invocation. */
  | {
      readonly kind: 'readsFileWrittenBy'
      /** The display name of the invocation that writes the file. */
      readonly displayName: string
      /** What links the two: the file or glob, or `the whole repository` for a task that reads all of it. */
      readonly files: string
    }
  /** A hook of another task named its task, which was not yet in the run, so the run added it with no arguments. */
  | { readonly kind: 'namedByHook' }

/** How many names a group of inclusion reasons shows before it says how many more there are. */
const NAMES_SHOWN_IN_A_GROUP = 3

/**
 * The short text of a reason, as the plan, the progress lines, the summary and a call's outcome say it, such as
 * `unchanged, passed 20 s ago` or `input changed: src/a.ts +2, unless buildSite runs`. The cause decided at its turn,
 * when there is one, follows the reason.
 */
export function formatReason(reason: ActionReason, decidedAtTurnBecause?: DecidedAtTurnCause): string {
  const cause = decidedAtTurnBecause ? `, unless ${formatDecidedAtTurnCause(decidedAtTurnBecause)}` : ''
  return `${formatActionReason(reason)}${cause}`
}

/** The short text of an action reason alone. */
function formatActionReason(reason: ActionReason): string {
  switch (reason.kind) {
    case 'unchanged': {
      const age = formatAge(Math.max(0, reason.checkedAtMs - reason.passedAtMs))
      return `unchanged, passed ${age} ago${reason.hasIrrelevantStateChanges ? ' (state changes judged irrelevant)' : ''}`
    }
    case 'forced': {
      return 'forced'
    }
    case 'neverPassed': {
      return 'no pass recorded'
    }
    case 'inputFileChanged': {
      const others = reason.otherChangedFileCount > 0 ? ` +${reason.otherChangedFileCount}` : ''
      const writer = reason.writtenBy === undefined ? '' : ` by ${reason.writtenBy}`
      return `input changed: ${reason.filePath}${others}${writer}`
    }
    case 'stateChanged': {
      return `state changed: ${reason.stateName}${reason.changedBy === undefined ? '' : ` by ${reason.changedBy}`}`
    }
    case 'stateChangedMoreThanRecorded': {
      return `state changed: ${reason.stateName} (more changes than recorded)`
    }
    case 'repositoryChanged': {
      return 'repository changed'
    }
    case 'dependencyChanged': {
      return 'dependency changed'
    }
    case 'outputFileChanged': {
      return `output changed: ${reason.filePath}`
    }
    case 'stateCannotBeChecked': {
      return `cannot check state: ${reason.stateName}`
    }
    case 'repositoryCannotBeChecked': {
      return `cannot check repository: ${reason.whyUnavailable}`
    }
    case 'notChecked': {
      return 'not checked'
    }
    case 'conditionSaidNo': {
      return `condition said no (for ${listNames(reason.dependentDisplayNames)})`
    }
  }
}

/** What follows `unless` for a cause decided at its turn. */
function formatDecidedAtTurnCause(cause: DecidedAtTurnCause): string {
  switch (cause.kind) {
    case 'earlierInvocationMayRun': {
      return `${cause.displayName} runs`
    }
    case 'fingerprintsTakenAtTurn': {
      return `${cause.stateNames.join(', ')} changed`
    }
  }
}

/** Names separated by commas, the first three and how many more when there are more than three. */
function listNames(names: readonly string[]): string {
  const unique = [...new Set(names)]
  if (unique.length <= NAMES_SHOWN_IN_A_GROUP) {
    return unique.join(', ')
  }
  return `${unique.slice(0, NAMES_SHOWN_IN_A_GROUP).join(', ')} +${unique.length - NAMES_SHOWN_IN_A_GROUP}`
}

/** How one inclusion reason joins a group: the words before the names, the name it adds, the words after. */
interface InclusionGroupPart {
  readonly before: string
  readonly name: string | undefined
  readonly after: string
}

/** The part of a group that an inclusion reason adds. */
function inclusionGroupPartOf(reason: InclusionReason): InclusionGroupPart {
  switch (reason.kind) {
    case 'dependencyOf': {
      return { before: 'for', name: reason.displayName, after: reason.isConditional ? ' (conditional)' : '' }
    }
    case 'runsBefore': {
      return { before: 'before', name: reason.displayName, after: '' }
    }
    case 'runsAfter': {
      return { before: 'after', name: reason.displayName, after: '' }
    }
    case 'runsAfterEvenOnFailure': {
      return { before: 'after', name: reason.displayName, after: ' ends' }
    }
    case 'readsStateChangedBy': {
      return { before: 'after', name: `${reason.displayName} (${reason.stateName})`, after: '' }
    }
    case 'readsFileWrittenBy': {
      return { before: 'after', name: `${reason.displayName} (${reason.files})`, after: '' }
    }
    case 'namedByHook': {
      return { before: 'named by a hook', name: undefined, after: '' }
    }
  }
}

/**
 * The short text of why an invocation is in the run, as the plan's last column says it: the reasons of one kind
 * grouped, such as `for generateAll, writeSecurityDocs, buildSite +2; after seedDatabase (database.seed)`, each group in
 * the order its first reason came.
 */
export function formatInclusionReasons(reasons: readonly InclusionReason[]): string {
  const groups = new Map<string, { part: InclusionGroupPart; names: string[] }>()
  for (const reason of reasons) {
    const part = inclusionGroupPartOf(reason)
    const groupKey = `${reason.kind}${part.after}`
    const group = groups.get(groupKey) ?? { part, names: [] }
    if (part.name !== undefined) {
      group.names.push(part.name)
    }
    groups.set(groupKey, group)
  }
  return [...groups.values()]
    .map(({ part, names }) =>
      names.length ? `${part.before} ${listNames(names)}${part.after}` : `${part.before}${part.after}`
    )
    .join('; ')
}
