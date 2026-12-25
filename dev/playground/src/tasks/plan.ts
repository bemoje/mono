import type { ActionReason } from './reasons'
/**
 * The plan (design 5.3, 5.4, 9.2). Starting from the invocations named on the command line, it walks to every
 * invocation they depend on or name in a hook, records an edge for each declaration that orders two of them (a state
 * that one changes and another reads among them), refuses what cannot run, checks for a cycle, and puts everything in
 * one order, each invocation with what will happen to it and why. The plan is made before anything starts, and nothing
 * in this file runs a task.
 */
import type { AnyState } from './defineState'
import type { AnyTask } from './task'
import type { DecidedAtTurnCause } from './reasons'
import type { InclusionReason } from './reasons'
import type { TaskArguments } from './plainData'
import type { TaskResult } from './plainData'
import type { TypedInvocation } from './task'
import { bindCommandLineArguments } from './task'
import { findCycle } from '@bemoje/queue'
import { findNonPlainValue } from './plainData'
import { formatInclusionReasons } from './reasons'
import { formatReason } from './reasons'
import { taskFileIdentity } from './discover'
import { topologicalOrder } from '@bemoje/queue'

/**
 * The declaration that puts one invocation before another, named as the field of the task that declares it
 * (`dependsOn`, `runsBefore`, `runsAfter`, `runsAfterEvenOnFailure`). `changesStateItReads`: one invocation changes a
 * state that the other reads (`changesState` and `readsState`). No task declares `writesWhatItReads`: the runner adds
 * it when one invocation writes a file that another reads.
 */
export type EdgeKind =
  | 'dependsOn'
  | 'runsBefore'
  | 'runsAfter'
  | 'runsAfterEvenOnFailure'
  | 'changesStateItReads'
  | 'writesWhatItReads'

/**
 * An edge of the plan: one invocation must come before another. The queue uses the edges to decide when an invocation
 * may start, and the plan prints them to say why an invocation is in the run.
 */
export interface Edge {
  /** The invocation that comes first: for a dependency, the one depended on. */
  readonly firstInvocationId: string
  /** The invocation that waits for the first: for a dependency, the dependent. */
  readonly thenInvocationId: string
  /** Why the order holds: a dependency, a hook, a state, or a file one writes and the other reads. */
  readonly edgeKind: EdgeKind
  /**
   * The display name of the invocation that declared it (for a `writesWhatItReads` or `changesStateItReads` edge: the
   * one that reads).
   */
  readonly declaredBy: string
  /** The condition of a dependency declared with `onlyWhen`: the dependency holds only when it returns true. */
  readonly onlyWhen?: () => boolean
  /**
   * What links the two, for an edge of a file or a state: the file that one invocation writes and the other reads, or
   * the name of the state that one changes and the other reads.
   */
  readonly explanation?: string
}

/**
 * The edge kinds after which the second invocation runs only when the first has passed. After every other kind, the
 * second waits only for the first to end, however it ended.
 */
export const EDGE_KINDS_REQUIRING_PASS: ReadonlySet<EdgeKind> = new Set<EdgeKind>([
  'dependsOn',
  'runsAfter',
  'changesStateItReads',
  'writesWhatItReads',
])

/**
 * An invocation: one task with one set of arguments, the unit that the plan orders and the runner runs. The same task
 * with other arguments is another invocation, and each invocation runs at most once in a run.
 */
export interface TaskInvocation {
  /** The task's file, its export and its arguments as text: two invocations are the same when their ids are. */
  readonly invocationId: string
  /** The task this invocation runs. */
  readonly task: AnyTask
  /** The arguments the task's function is called with, as its parser made them. */
  readonly taskArguments: TaskArguments
  /** How the plan and the summary show it: the task's name and its command-line arguments. */
  readonly displayName: string
  /** The task bound to its arguments, ready to be started. */
  readonly typedInvocation: TypedInvocation<TaskResult>
  /** Whether it was named on the command line (or in a call from TypeScript) rather than reached as a dependency. */
  readonly isNamedOnCommandLine: boolean
  /**
   * Whether the walk added it, with no arguments, because a hook names a task not yet in the run.
   */
  readonly isAddedAsHookTarget: boolean
}

/**
 * What the plan predicts will happen to an invocation, before anything starts: it will run, it will be skipped because
 * it is up to date, or it may go either way and is decided when its turn comes (`maybe`).
 */
export interface PredictedAction {
  /** What will happen to it: it runs, it is skipped, or it is decided at its turn. */
  readonly action: 'run' | 'skipped' | 'maybe'
  /** Why, as data; `formatReason` gives the short text the plan prints, such as `unchanged, passed 4 min ago`. */
  readonly reason: ActionReason
  /**
   * For a `maybe` that would otherwise be a skip: what before its turn may change what it depends on, printed after
   * the reason, such as `, unless build runs`.
   */
  readonly decidedAtTurnBecause?: DecidedAtTurnCause
}

/** One line of the plan: an invocation, what will happen to it and why, and why it is in the run at all. */
export interface PlannedInvocation extends PredictedAction {
  /** The invocation this line is about. */
  readonly invocation: TaskInvocation
  /**
   * Why it is in the run and what orders it, beyond being named, as data; `formatInclusionReasons` gives the short
   * text the plan prints, such as `for deploy 1.2`.
   */
  readonly inclusionReasons: readonly InclusionReason[]
}

/**
 * The plan of a run: every invocation in the one order the runner will come to them, and the edges between them. The
 * runner prints it before the run starts (`--plan` prints it and runs nothing), and gives it to a repository's
 * `onStart`.
 */
export interface Plan {
  /** Every invocation of the run, in the order the runner will come to them. */
  readonly plannedInvocations: readonly PlannedInvocation[]
  /** Every edge between two invocations of the run, declared by a task or added by the runner. */
  readonly edges: readonly Edge[]
  /**
   * What the runner found and added of its own, such as an edge from a task that writes a file to one that reads it.
   */
  readonly runnerNotes: readonly string[]
}

/**
 * An invocation named on the command line or in a call from TypeScript, before the plan is made: the task bound to its
 * arguments, and the command-line arguments it was given, which become its display name.
 */
export interface NamedInvocation {
  readonly typedInvocation: TypedInvocation<TaskResult>
  /**
   * The command-line arguments as typed; undefined for a call from TypeScript, whose display name is made from its
   * arguments.
   */
  readonly commandLineArguments: readonly string[] | undefined
}

/** What the plan asks of the up-to-date check (upToDate.ts). Without these, the plan predicts that everything runs. */
export interface PlanOptions {
  /** Edges the runner finds of its own (design 7.3), given every invocation of the walk and the edges declared. */
  readonly findImpliedEdges?: (
    invocations: readonly TaskInvocation[],
    declared: readonly Edge[]
  ) => { edges: readonly Edge[]; notes: readonly string[] }
  /** Predicts what will happen to an invocation, given what was predicted for those before it. Default: it runs. */
  readonly predictAction?: (
    invocation: TaskInvocation,
    plannedBefore: ReadonlyMap<string, PredictedAction>
  ) => PredictedAction
}

/**
 * The id of an invocation: its task's file in one form (`taskFileIdentity`), `#`, the task's name, a space, and its
 * arguments as JSON with sorted keys.
 */
export function invocationIdOf(task: AnyTask, taskArguments: TaskArguments): string {
  return `${taskIdentityOf(task)} ${jsonWithSortedKeys(taskArguments)}`
}

/** A task in one form, its file and its export: `c:/repo/tasks/build.ts#build` on Windows. */
export function taskIdentityOf(task: AnyTask): string {
  return `${taskFileIdentity(task.fileUrl)}#${task.name}`
}

/**
 * The value as JSON with the keys of every object sorted, so that equal data always gives equal text (for ids and
 * hashes).
 */
export function jsonWithSortedKeys(value: unknown): string {
  return JSON.stringify(value, (_key, one: unknown) => {
    if (one === null || typeof one !== 'object' || Array.isArray(one)) {
      return one
    }
    return Object.fromEntries(Object.entries(one).sort(([a], [b]) => a.localeCompare(b)))
  })
}

/**
 * The arguments of an invocation as they would be typed on the command line, for the display name of an invocation that
 * was not named with its own: each positional value, each boolean option that is on as its flag, each other option with
 * its value.
 */
export function argumentsAsCommandLine(taskArguments: TaskArguments): string {
  const commandLineArguments = taskArguments.flatMap((one): string[] => {
    if (one === undefined || one === null) {
      return []
    }
    if (Array.isArray(one)) {
      return one.map((item) => (typeof item === 'string' ? item : jsonWithSortedKeys(item)))
    }
    if (typeof one === 'object') {
      return Object.entries(one).flatMap(([key, value]): string[] => {
        if (value === false || value === undefined) {
          return []
        }
        const flag = `--${key.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`
        return value === true
          ? [flag]
          : [`${flag} ${typeof value === 'string' ? value : jsonWithSortedKeys(value)}`]
      })
    }
    return [String(one)]
  })
  return commandLineArguments.join(' ')
}

const isSameTask = (a: AnyTask, b: AnyTask) => taskIdentityOf(a) === taskIdentityOf(b)

/**
 * Makes the plan of a run, or says why the run is refused, each refusal naming the task and what to do. From the
 * invocations named, the walk follows `dependsOn` and the hooks to the end and adds every invocation it reaches, each
 * once; a destructive task (`isDestructive`) is added only when it is named. A hook applies to every invocation of its
 * target in the run, and adds one with no arguments when there is none. A state adds no invocation: it orders those of
 * the run that change it before those that read it. The cycle check and the order are made once, on every edge,
 * whatever its condition.
 */
export function planRun(
  namedInvocations: readonly NamedInvocation[],
  options: PlanOptions = {}
): Plan | { refusalMessages: string[] } {
  const invocations: TaskInvocation[] = []
  const invocationsById = new Map<string, TaskInvocation>()
  const refusals: string[] = []
  const edges: Edge[] = []
  const hooks: {
    declarer: TaskInvocation
    edgeKind: 'runsBefore' | 'runsAfter' | 'runsAfterEvenOnFailure'
    target: AnyTask
  }[] = []

  const add = (
    typedInvocation: TypedInvocation<TaskResult>,
    reachOptions: {
      isNamedOnCommandLine: boolean
      isAddedAsHookTarget: boolean
      commandLineArguments?: readonly string[]
    }
  ) => {
    const invocationId = invocationIdOf(typedInvocation.task, typedInvocation.taskArguments)
    const known = invocationsById.get(invocationId)
    if (known) {
      return known
    }
    const argumentsText =
      reachOptions.commandLineArguments === undefined
        ? argumentsAsCommandLine(typedInvocation.taskArguments)
        : reachOptions.commandLineArguments.join(' ')
    const invocation: TaskInvocation = {
      invocationId,
      task: typedInvocation.task,
      taskArguments: typedInvocation.taskArguments,
      displayName: argumentsText ? `${typedInvocation.task.name} ${argumentsText}` : typedInvocation.task.name,
      typedInvocation,
      isNamedOnCommandLine: reachOptions.isNamedOnCommandLine,
      isAddedAsHookTarget: reachOptions.isAddedAsHookTarget,
    }
    invocationsById.set(invocationId, invocation)
    invocations.push(invocation)
    const problem = findNonPlainValue(typedInvocation.taskArguments, 'its arguments')
    if (problem) {
      refusals.push(`${invocation.displayName}: ${problem}; arguments cross to a worker, so they are plain data`)
    }
    return invocation
  }

  const reach = (
    typedInvocation: TypedInvocation<TaskResult>,
    reachedBecause: string,
    isHookTarget: boolean
  ): TaskInvocation | undefined => {
    const invocationId = invocationIdOf(typedInvocation.task, typedInvocation.taskArguments)
    const known = invocationsById.get(invocationId)
    if (known) {
      return known
    }
    if (typedInvocation.task.isDestructive) {
      refusals.push(
        `${typedInvocation.task.name} is destructive (isDestructive), and ${reachedBecause} without it being named: a destructive task runs only when it is named on the command line`
      )
      return undefined
    }
    return add(typedInvocation, { isNamedOnCommandLine: false, isAddedAsHookTarget: isHookTarget })
  }

  const reachWithoutArguments = (
    task: AnyTask,
    reachedBecause: string,
    isHookTarget: boolean
  ): TaskInvocation | undefined => {
    const outcome = bindCommandLineArguments(task, [])
    if ('typedInvocation' in outcome) {
      return reach(outcome.typedInvocation, reachedBecause, isHookTarget)
    }
    const reason = 'errorMessages' in outcome ? outcome.errorMessages.join('; ') : 'it asks for help'
    refusals.push(
      `${task.name} cannot run without arguments (${reason}), and ${reachedBecause}: name it with its arguments, or give them where it is depended on (dependency(${task.name}, { taskArguments }))`
    )
    return undefined
  }

  for (const one of namedInvocations) {
    add(one.typedInvocation, {
      isNamedOnCommandLine: true,
      isAddedAsHookTarget: false,
      ...(one.commandLineArguments ? { commandLineArguments: one.commandLineArguments } : {}),
    })
  }

  for (let next = 0; ; ) {
    for (; next < invocations.length; next++) {
      const invocation = invocations[next]
      if (!invocation) {
        continue
      }
      for (const dependency of invocation.typedInvocation.dependencies()) {
        const reachedBecause = `${invocation.displayName} depends on it`
        const target = dependency.typedInvocation
          ? reach(dependency.typedInvocation, reachedBecause, false)
          : reachWithoutArguments(dependency.task, reachedBecause, false)
        if (target) {
          edges.push({
            firstInvocationId: target.invocationId,
            thenInvocationId: invocation.invocationId,
            edgeKind: 'dependsOn',
            declaredBy: invocation.displayName,
            ...(dependency.onlyWhen ? { onlyWhen: dependency.onlyWhen } : {}),
          })
        }
      }
      const { task } = invocation
      for (const target of task.runsBefore()) {
        hooks.push({ declarer: invocation, edgeKind: 'runsBefore', target })
      }
      for (const target of task.runsAfter()) {
        hooks.push({ declarer: invocation, edgeKind: 'runsAfter', target })
      }
      for (const target of task.runsAfterEvenOnFailure()) {
        hooks.push({ declarer: invocation, edgeKind: 'runsAfterEvenOnFailure', target })
      }
    }
    const missing = hooks.filter((hook) => !invocations.some((one) => isSameTask(one.task, hook.target)))
    for (const hook of missing) {
      if (invocations.some((one) => isSameTask(one.task, hook.target))) {
        continue
      }
      reachWithoutArguments(hook.target, `${hook.declarer.displayName} names it (${hook.edgeKind})`, true)
    }
    if (next >= invocations.length) {
      break
    }
  }

  for (const hook of hooks) {
    for (const target of invocations.filter((one) => isSameTask(one.task, hook.target))) {
      const declarerFirst = hook.edgeKind === 'runsBefore'
      edges.push({
        firstInvocationId: declarerFirst ? hook.declarer.invocationId : target.invocationId,
        thenInvocationId: declarerFirst ? target.invocationId : hook.declarer.invocationId,
        edgeKind: hook.edgeKind,
        declaredBy: hook.declarer.displayName,
      })
    }
  }

  refusals.push(...findStatesSharingAName(invocations))
  if (refusals.length) {
    return { refusalMessages: refusals }
  }

  edges.push(...findStateEdges(invocations))
  const impliedEdges = options.findImpliedEdges?.(invocations, edges) ?? { edges: [], notes: [] }
  edges.push(...impliedEdges.edges)

  const waitsOn = (invocationId: string) =>
    edges.filter((edge) => edge.thenInvocationId === invocationId).map((edge) => edge.firstInvocationId)
  const cycle = findCycle(
    invocations.map((one) => one.invocationId),
    waitsOn
  )
  if (cycle) {
    return { refusalMessages: [formatCycle(cycle, edges, invocationsById)] }
  }

  const order = topologicalOrder(
    invocations.map((one) => one.invocationId),
    waitsOn
  )
  const predictAction =
    options.predictAction ?? ((): PredictedAction => ({ action: 'run', reason: { kind: 'notChecked' } }))
  const plannedActions = new Map<string, PredictedAction>()
  const plannedInvocations: PlannedInvocation[] = []
  for (const invocationId of order) {
    const invocation = invocationsById.get(invocationId)
    if (!invocation) {
      continue
    }
    const predictedAction = isSettledOnlyAtTurn(
      predictAction(invocation, plannedActions),
      invocationId,
      edges,
      plannedActions,
      invocationsById
    )
    // Reached only through dependencies with a condition: whether it is wanted at all is decided at its turn
    const isDependedOnOnlyConditionally =
      !invocation.isNamedOnCommandLine &&
      !invocation.isAddedAsHookTarget &&
      edges
        .filter(
          (edge) =>
            edge.thenInvocationId !== invocationId &&
            edge.firstInvocationId === invocationId &&
            edge.edgeKind === 'dependsOn'
        )
        .every((edge) => edge.onlyWhen)
    const action =
      predictedAction.action === 'run' && isDependedOnOnlyConditionally ? 'maybe' : predictedAction.action
    const plannedAction: PredictedAction = { ...predictedAction, action }
    plannedActions.set(invocationId, plannedAction)
    plannedInvocations.push({
      invocation,
      ...plannedAction,
      inclusionReasons: inclusionReasonsOf(invocation, edges, invocationsById),
    })
  }
  return { plannedInvocations, edges, runnerNotes: impliedEdges.notes }
}

/**
 * The refusals for two different states of one name among the states the invocations read or change: a state is known
 * by its name in the run record and in a report from a worker, so a name means one state.
 */
function findStatesSharingAName(invocations: readonly TaskInvocation[]): string[] {
  const statesByName = new Map<string, { state: AnyState; namedBy: string }>()
  const refusals: string[] = []
  for (const invocation of invocations) {
    const { task } = invocation
    for (const state of [...task.readsState.map((reading) => reading.state), ...task.changesState]) {
      const known = statesByName.get(state.name)
      if (!known) {
        statesByName.set(state.name, { state, namedBy: task.name })
      } else if (known.state !== state) {
        refusals.push(
          `two states are named ${state.name} (one named by ${known.namedBy}, one by ${task.name}): give each state its own name, or let both tasks import the one`
        )
      }
    }
  }
  return [...new Set(refusals)]
}

/**
 * An edge from each invocation that changes a state to each invocation of another task that reads it. Two invocations
 * of one task that reads and changes a state (a seed of two databases) are not ordered by it.
 */
function findStateEdges(invocations: readonly TaskInvocation[]): Edge[] {
  const edges: Edge[] = []
  for (const changer of invocations) {
    for (const state of changer.task.changesState) {
      for (const reader of invocations) {
        if (isSameTask(reader.task, changer.task)) {
          continue
        }
        if (!reader.task.readsState.some((reading) => reading.state.name === state.name)) {
          continue
        }
        edges.push({
          firstInvocationId: changer.invocationId,
          thenInvocationId: reader.invocationId,
          edgeKind: 'changesStateItReads',
          declaredBy: reader.displayName,
          explanation: state.name,
        })
      }
    }
  }
  return edges
}

/**
 * Turns a predicted `skipped` into a `maybe` when an invocation before it, which will or may run, changes a state it
 * reads or writes a file it reads: whether it is still up to date is then decided at its turn.
 */
function isSettledOnlyAtTurn(
  predictedAction: PredictedAction,
  invocationId: string,
  edges: readonly Edge[],
  plannedActions: ReadonlyMap<string, PredictedAction>,
  invocationsById: ReadonlyMap<string, TaskInvocation>
): PredictedAction {
  if (predictedAction.action !== 'skipped') {
    return predictedAction
  }
  const first = edges.find(
    (edge) =>
      edge.thenInvocationId === invocationId &&
      (edge.edgeKind === 'changesStateItReads' || edge.edgeKind === 'writesWhatItReads') &&
      plannedActions.get(edge.firstInvocationId)?.action !== 'skipped'
  )
  if (!first) {
    return predictedAction
  }
  return {
    action: 'maybe',
    reason: predictedAction.reason,
    decidedAtTurnBecause: {
      kind: 'earlierInvocationMayRun',
      displayName: invocationsById.get(first.firstInvocationId)?.displayName ?? first.firstInvocationId,
      edgeKind: first.edgeKind === 'changesStateItReads' ? 'changesStateItReads' : 'writesWhatItReads',
    },
  }
}

/** Why an invocation is in the run and what orders it, as data, one reason per edge in the order of the edges. */
function inclusionReasonsOf(
  invocation: TaskInvocation,
  edges: readonly Edge[],
  invocationsById: ReadonlyMap<string, TaskInvocation>
): InclusionReason[] {
  const displayName = (invocationId: string) => invocationsById.get(invocationId)?.displayName ?? invocationId
  const reasons: InclusionReason[] = []
  for (const edge of edges) {
    if (edge.edgeKind === 'dependsOn' && edge.firstInvocationId === invocation.invocationId) {
      reasons.push({
        kind: 'dependencyOf',
        displayName: displayName(edge.thenInvocationId),
        isConditional: edge.onlyWhen !== undefined,
      })
    } else if (edge.edgeKind === 'runsBefore' && edge.firstInvocationId === invocation.invocationId) {
      reasons.push({ kind: 'runsBefore', displayName: displayName(edge.thenInvocationId) })
    } else if (edge.edgeKind === 'runsAfter' && edge.thenInvocationId === invocation.invocationId) {
      reasons.push({ kind: 'runsAfter', displayName: displayName(edge.firstInvocationId) })
    } else if (edge.edgeKind === 'runsAfterEvenOnFailure' && edge.thenInvocationId === invocation.invocationId) {
      reasons.push({ kind: 'runsAfterEvenOnFailure', displayName: displayName(edge.firstInvocationId) })
    } else if (edge.edgeKind === 'changesStateItReads' && edge.thenInvocationId === invocation.invocationId) {
      reasons.push({
        kind: 'readsStateChangedBy',
        displayName: displayName(edge.firstInvocationId),
        stateName: edge.explanation ?? 'a state',
      })
    } else if (edge.edgeKind === 'writesWhatItReads' && edge.thenInvocationId === invocation.invocationId) {
      reasons.push({
        kind: 'readsFileWrittenBy',
        displayName: displayName(edge.firstInvocationId),
        files: edge.explanation ?? 'a file',
      })
    }
  }
  if (invocation.isAddedAsHookTarget && !reasons.length) {
    reasons.push({ kind: 'namedByHook' })
  }
  return reasons
}

/** A cycle, link by link: who waits for whom, and which declaration says so. */
function formatCycle(
  cycle: readonly string[],
  edges: readonly Edge[],
  invocationsById: ReadonlyMap<string, TaskInvocation>
): string {
  const displayName = (invocationId: string) => invocationsById.get(invocationId)?.displayName ?? invocationId
  const links: string[] = []
  for (let i = 0; i + 1 < cycle.length; i++) {
    const waiting = cycle[i] ?? ''
    const first = cycle[i + 1] ?? ''
    const edge = edges.find((one) => one.thenInvocationId === waiting && one.firstInvocationId === first)
    links.push(`  ${displayName(waiting)} waits for ${displayName(first)}: ${edge ? formatEdge(edge) : 'an edge'}`)
  }
  return [
    'a cycle, which no order can satisfy (every condition, hook and state counts):',
    ...links,
    'Take one of these declarations out.',
  ].join('\n')
}

/** One link of a cycle: the declaration that orders the two invocations. */
function formatEdge(edge: Edge): string {
  switch (edge.edgeKind) {
    case 'dependsOn': {
      return `${edge.declaredBy} depends on it (dependsOn${edge.onlyWhen ? ', with onlyWhen' : ''})`
    }
    case 'runsBefore': {
      return `${edge.declaredBy} runs before it (runsBefore)`
    }
    case 'runsAfter': {
      return `${edge.declaredBy} runs after it (runsAfter)`
    }
    case 'runsAfterEvenOnFailure': {
      return `${edge.declaredBy} runs after it ends (runsAfterEvenOnFailure)`
    }
    case 'changesStateItReads': {
      return `${edge.declaredBy} reads ${edge.explanation ?? 'a state'}, which it changes (readsState, changesState)`
    }
    case 'writesWhatItReads': {
      return `it writes what ${edge.declaredBy} reads${edge.explanation ? ` (${edge.explanation})` : ''}`
    }
  }
}

/**
 * How wide the plan's reason column is padded at most. The common reasons fit (`unchanged, passed 12 min ago` is 28
 * characters); one with a long path (`input changed: src/features/economic/specs/customersapi.v3.1.0.json`) would push
 * the last column of every line far to the right, so a reason longer than this is not padded to: it overflows on its
 * own line, two spaces before its last column.
 */
const REASON_COLUMN_MAX_WIDTH = 32

/**
 * The plan as the runner prints it: a header row, then every invocation in its order with its number, its display
 * name, what will happen to it, the short text of why, and why it is in the run; then the runner's notes. Every column
 * but the last is padded to its widest text, the header's included, so that the columns line up; the reason column only
 * to its widest text of at most `REASON_COLUMN_MAX_WIDTH` characters.
 */
export function formatPlan(plan: Plan): string {
  const header = ['#', 'task', 'action', 'reason', 'in the run']
  const rows = plan.plannedInvocations.map((entry, i) => [
    `${i + 1}`,
    entry.invocation.displayName,
    entry.action,
    formatReason(entry.reason, entry.decidedAtTurnBecause),
    formatInclusionReasons(entry.inclusionReasons),
  ])
  const table = [header, ...rows]
  const widths = [0, 1, 2, 3].map((column) =>
    Math.max(
      ...table
        .map((row) => (row[column] ?? '').length)
        .filter((length, row) => column !== 3 || row === 0 || length <= REASON_COLUMN_MAX_WIDTH)
    )
  )
  const lines = table.map((row) =>
    `  ${(row[0] ?? '').padStart(widths[0] ?? 0)}  ${(row[1] ?? '').padEnd(widths[1] ?? 0)}  ${(row[2] ?? '').padEnd(widths[2] ?? 0)}  ${(row[3] ?? '').padEnd(widths[3] ?? 0)}  ${row[4] ?? ''}`.trimEnd()
  )
  return ['plan', ...lines, ...plan.runnerNotes.map((explanation) => `  note: ${explanation}`)].join('\n')
}
