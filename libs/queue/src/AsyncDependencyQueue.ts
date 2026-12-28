import type { AsyncDependencyQueueOptions } from './types/AsyncDependencyQueueOptions'
import type { Decision } from './types/Decision'
import type { EndedState } from './types/EndedState'
import type { QueueReport } from './types/QueueReport'
import type { RunControl } from './types/RunControl'
import type { StopMode } from './types/StopMode'
import type { StoredTaskDefinition } from './types/StoredTaskDefinition'
import type { TaskDefinitions } from './types/TaskDefinitions'
import type { TaskReport } from './types/TaskReport'
import { findCycle } from './findCycle'
import { topologicalOrder } from './topologicalOrder'
import { toError } from '@bemoje/fn/toError'

/** What a node waits for of another: that it passed (or was skipped), or only that it ended. */
type WaitsUntil = 'passed' | 'ended'

/** A task as the queue holds it while it runs: its definition, its edges and its report so far. */
interface Node<TaskNames extends string> {
  name: TaskNames
  definition: StoredTaskDefinition<TaskNames>
  /** What it waits on, and for what. */
  waitsOn: Map<TaskNames, WaitsUntil>
  /** What waits on it: the lookup of dependents. */
  waitedOnBy: Set<TaskNames>
  report: TaskReport
  /** Set by an invalidation: it runs whatever its decision would say. */
  isForcedToRun: boolean
  /** Set when it is invalidated while it runs: when it ends, it waits again. */
  shouldRerunWhenEnded: boolean
  /** Why it was invalidated, for the message when it would be invalidated once too often. */
  invalidationReasons: string[]
  /** When it became free to start, as a count: among equal priorities, the one free first starts first. */
  readySince?: number
  stopController?: AbortController
  killController?: AbortController
  timers: ReturnType<typeof setTimeout>[]
}

const ENDED: ReadonlySet<string> = new Set<EndedState>(['passed', 'failed', 'skipped', 'not run', 'stopped'])
const BLOCKING: ReadonlySet<string> = new Set<EndedState>(['failed', 'not run', 'stopped'])

/** How many times one node may be invalidated in a run: once. A second time ends the run. */
const MAX_RERUNS = 1

/**
 * Represents an asynchronous queue that manages task execution based on dependencies and priority.
 *
 * @remarks
 * A task starts when every one it depends on has passed (or was skipped) and every one it is ordered after has ended,
 * at most `concurrency` at once, the higher priority first and the one defined first among equals. A task that fails
 * does not make {@link AsyncDependencyQueue.run} reject: what became of every task is in the report it resolves with.
 */
export class AsyncDependencyQueue<TaskNames extends string> {
  private readonly nodes = new Map<TaskNames, Node<TaskNames>>()
  /** The names in the order they are looked at: by priority, then as defined, never before what they wait on. */
  private readonly order: TaskNames[]
  private readonly concurrency: number
  private readonly options: AsyncDependencyQueueOptions<TaskNames>
  private runningCount = 0
  private readyCount = 0
  private stopReason: string | undefined
  private fatalReason: string | undefined
  private started = false
  /** A pass of the pump is under way. */
  private isPumping = false
  /** The queue was changed from within the pass that is under way. */
  private isPassStale = false
  private finish: ((report: QueueReport<TaskNames>) => void) | undefined

  /**
   * Creates an instance of {@link AsyncDependencyQueue}.
   *
   * @throws {TypeError} If `concurrency` is not a number. One below 1 counts as 1.
   * @throws {Error} If a task depends on, or is ordered after, a name that is not a task of the map.
   */
  constructor(queueOptions: AsyncDependencyQueueOptions<TaskNames>) {
    this.options = queueOptions
    // With a limit that is not a number nothing could ever start: it is refused, as version 1 refused it
    const concurrency = Math.floor(queueOptions.concurrency)
    if (Number.isNaN(concurrency)) {
      throw new TypeError(`Expected \`concurrency\` to be a number, got \`${String(queueOptions.concurrency)}\``)
    }
    this.concurrency = Math.max(1, concurrency)
    const definitions: TaskDefinitions<TaskNames> = queueOptions.taskDefinitions
    for (const name in definitions) {
      const definition: StoredTaskDefinition<TaskNames> = definitions[name]
      const waitsOn = new Map<TaskNames, WaitsUntil>()
      for (const other of definition.runsAfterEndOf ?? []) {
        waitsOn.set(other, 'ended')
      }
      for (const other of definition.dependencies) {
        waitsOn.set(other, 'passed')
      }
      this.nodes.set(name, {
        name,
        definition,
        waitsOn,
        waitedOnBy: new Set(),
        report: { state: 'waiting', rerunCount: 0 },
        isForcedToRun: false,
        shouldRerunWhenEnded: false,
        invalidationReasons: [],
        timers: [],
      })
    }
    for (const node of this.nodes.values()) {
      for (const other of node.waitsOn.keys()) {
        const target = this.nodes.get(other)
        if (!target) {
          throw new Error(`${node.name} depends on ${other}, which is not a task of this queue`)
        }
        target.waitedOnBy.add(node.name)
      }
    }
    this.order = this.sortedNames()
  }

  /**
   * Initiates the execution of the task queue, and resolves when every task has ended: a failed one is in the report,
   * never a rejection.
   *
   * @throws {Error} If the task definitions are empty, or contain a cycle (named).
   */
  async run(): Promise<QueueReport<TaskNames>> {
    if (this.nodes.size === 0) {
      throw new Error('The task definitions contain a cycle or are empty')
    }
    const cycle = findCycle(this.nodes.keys(), (name) => {
      return this.nodeOf(name).waitsOn.keys()
    })
    if (cycle) {
      throw new Error(`Circular dependencies detected in task definitions: ${cycle.join(' -> ')}`)
    }
    if (this.started) {
      throw new Error('This queue has run already')
    }
    this.started = true
    return new Promise((resolve) => {
      this.finish = resolve
      this.pump()
    })
  }

  /** The report of one task so far. */
  reportOf(name: TaskNames): Readonly<TaskReport> {
    return this.nodeOf(name).report
  }

  /** What waits on a task, directly. */
  dependentsOf(name: TaskNames): readonly TaskNames[] {
    return [...this.nodeOf(name).waitedOnBy]
  }

  /**
   * Invalidates a task and everything that waits on it, directly or through others: each that passed, was skipped or
   * runs is run again (whatever its decision says), after what it waits on. One that runs is stopped as its stop mode
   * allows and runs again when it has ended. A task invalidated a second time in a run ends the run.
   */
  invalidate(name: TaskNames, invalidationReason: string): void {
    if (this.finish === undefined && this.started) {
      return
    }
    const affected = this.withDependents(name)
    this.options.onInvalidate?.(affected)
    for (const affectedName of affected) {
      const node = this.nodeOf(affectedName)
      const reason =
        affectedName === name
          ? invalidationReason
          : `${this.displayNameOf(name)} was invalidated (${invalidationReason})`
      node.isForcedToRun = true
      const { state } = node.report
      if (state === 'passed' || state === 'skipped' || state === 'running') {
        if (node.report.rerunCount >= MAX_RERUNS) {
          this.end(
            `${this.displayNameOf(affectedName)} would be invalidated a second time in this run: ${[...node.invalidationReasons, reason].join('; then ')}. ` +
              'The tasks that invalidate it undo each other'
          )
          return
        }
        node.invalidationReasons.push(reason)
        if (state === 'running') {
          node.shouldRerunWhenEnded = true
          this.stopNode(node)
        } else {
          node.readySince = undefined
          node.report = {
            state: 'waiting',
            reason: `invalidated: ${reason}`,
            rerunCount: node.report.rerunCount + 1,
          }
          this.changed(node)
        }
      }
    }
    this.pump()
  }

  /**
   * Stops the run: nothing new starts but the tasks marked `runsEvenAfterFailure`, what runs is stopped as its stop
   * mode allows, and the rest is not run.
   */
  stop(reason: string): void {
    this.stopWithoutPump(reason)
    this.pump()
  }

  /**
   * Ends the run because something cannot be put right: it is stopped, and the report's `fatalReason` says why.
   */
  end(reason: string): void {
    this.fatalReason ??= reason
    this.stop(reason)
    this.pump()
  }

  /** The stop's own work, for a step that pumps after it. */
  private stopWithoutPump(reason: string): void {
    if (this.stopReason !== undefined) {
      return
    }
    this.stopReason = reason
    // A pass of the pump that is under way took its tasks to be free to start before the stop
    this.isPassStale = true
    for (const node of this.nodes.values()) {
      if (node.report.state === 'running') {
        this.stopNode(node)
      }
    }
  }

  /** A task's name as the messages show it. */
  private displayNameOf(name: TaskNames): string {
    return this.options.displayNameOf?.(name) ?? name
  }

  private nodeOf(name: TaskNames): Node<TaskNames> {
    const node = this.nodes.get(name)
    if (!node) {
      throw new Error(`${name} is not a task of this queue`)
    }
    return node
  }

  /** The task and all that waits on it, directly or through others, each once, in the queue's order. */
  private withDependents(name: TaskNames): TaskNames[] {
    const visited = new Set<TaskNames>([name])
    const todo = [name]
    for (let next = todo.pop(); next !== undefined; next = todo.pop()) {
      for (const dependent of this.nodeOf(next).waitedOnBy) {
        if (!visited.has(dependent)) {
          visited.add(dependent)
          todo.push(dependent)
        }
      }
    }
    return this.order.filter((one) => {
      return visited.has(one)
    })
  }

  /**
   * A topological order that takes, of the names free to go, the highest priority first, then the one defined first.
   */
  private sortedNames(): TaskNames[] {
    return topologicalOrder(
      [...this.nodes.keys()],
      (name) => {
        return this.nodeOf(name).waitsOn.keys()
      },
      (name) => {
        return this.nodeOf(name).definition.priority ?? 0
      }
    )
  }

  /**
   * Tells `onStateChange`. What it throws ends the run at once, as `end` does, the pump that follows every change
   * doing the rest; so it is never an unhandled rejection of the step that ended a node.
   */
  private changed(node: Node<TaskNames>): void {
    try {
      this.options.onStateChange?.(node.name, node.report)
    } catch (error) {
      const reason = `telling of ${this.displayNameOf(node.name)} (${node.report.state}) threw: ${toError(error).message}`
      this.fatalReason ??= reason
      this.stopWithoutPump(reason)
    }
  }

  private setEnded(node: Node<TaskNames>, report: Omit<TaskReport, 'rerunCount'>): void {
    node.report = { ...report, rerunCount: node.report.rerunCount }
    this.changed(node)
  }

  /** What it waits on that ended in a way that blocks it, with that state; undefined when nothing does. */
  private blockerOf(node: Node<TaskNames>): { name: TaskNames; state: string } | undefined {
    for (const [other, until] of node.waitsOn) {
      const { state } = this.nodeOf(other).report
      if (until === 'passed' && BLOCKING.has(state)) {
        return { name: other, state }
      }
    }
    return undefined
  }

  private allEnded(node: Node<TaskNames>): boolean {
    for (const other of node.waitsOn.keys()) {
      if (!ENDED.has(this.nodeOf(other).report.state)) {
        return false
      }
    }
    return true
  }

  /**
   * Starts what may start, ends what cannot, and finishes the run when nothing runs and nothing can start.
   *
   * What it tells (`onStateChange`) may call the queue back while a pass is under way: `stop`, `end`, `invalidate`.
   * Such a call does not start a pass inside the pass. It marks the pass as stale: that pass starts nothing more,
   * since what it took to be free may no longer be, and another pass follows it.
   */
  private pump(): void {
    if (this.isPumping) {
      this.isPassStale = true
      return
    }
    this.isPumping = true
    try {
      do {
        this.isPassStale = false
        this.pumpOnce()
      } while (this.isPassStale)
    } finally {
      this.isPumping = false
    }
  }

  /** One pass of `pump`. */
  private pumpOnce(): void {
    if (!this.finish) {
      return
    }
    const candidates: { node: Node<TaskNames>; readySince: number }[] = []
    for (const name of this.order) {
      const node = this.nodeOf(name)
      const { state } = node.report
      if (state !== 'waiting' && state !== 'ready') {
        continue
      }
      const blocker = this.blockerOf(node)
      if (blocker) {
        this.setEnded(node, {
          state: 'not run',
          reason: `${this.displayNameOf(blocker.name)} ${blocker.state === 'failed' ? 'failed' : `was ${blocker.state}`}`,
        })
        continue
      }
      if (this.stopReason !== undefined && !node.definition.runsEvenAfterFailure) {
        this.setEnded(node, { state: 'not run', reason: `the run stopped: ${this.stopReason}` })
        continue
      }
      if (!this.allEnded(node)) {
        continue
      }
      node.readySince ??= this.readyCount++
      candidates.push({ node, readySince: node.readySince })
    }
    // Of those free to go: the higher priority first, then the one free first, as version 1 of this queue did
    candidates.sort((a, b) => {
      return (b.node.definition.priority ?? 0) - (a.node.definition.priority ?? 0) || a.readySince - b.readySince
    })
    if (this.isPassStale) {
      return
    }
    for (const { node } of candidates) {
      if (this.runningCount < this.concurrency) {
        this.start(node)
      } else if (node.report.state !== 'ready') {
        node.report = { ...node.report, state: 'ready' }
        this.changed(node)
      }
      if (this.isPassStale) {
        return
      }
    }
    if (this.runningCount === 0) {
      const finish = this.finish
      this.finish = undefined
      // Every node has ended here: one that waits is, in each pass, ended, kept for one that runs, or started
      const taskReports = new Map<TaskNames, Readonly<TaskReport>>()
      for (const [name, node] of this.nodes) {
        taskReports.set(name, node.report)
      }
      finish({ taskReports, ...(this.fatalReason === undefined ? {} : { fatalReason: this.fatalReason }) })
    }
  }

  private start(node: Node<TaskNames>): void {
    this.runningCount++
    const stopController = new AbortController()
    const killController = new AbortController()
    node.stopController = stopController
    node.killController = killController
    const startedAtMs = Date.now()
    // Told once its decision says it runs (runNode): a node skipped is never said to have run
    node.report = { state: 'running', startedAtMs, rerunCount: node.report.rerunCount }
    const control: RunControl = { stopSignal: stopController.signal, killSignal: killController.signal }
    void this.runNode(node, control).then((report) => {
      for (const timer of node.timers) {
        clearTimeout(timer)
      }
      node.timers = []
      if (node.report.state !== 'running') {
        return
      } // ended already: it did not stop, and the run went on without it
      this.runningCount--
      const durationMs = Date.now() - startedAtMs
      if (node.shouldRerunWhenEnded) {
        node.shouldRerunWhenEnded = false
        node.readySince = undefined
        node.report = {
          state: 'waiting',
          reason: `invalidated while it ran: ${node.invalidationReasons.at(-1)}`,
          rerunCount: node.report.rerunCount + 1,
          durationMs,
        }
        this.changed(node)
      } else {
        this.setEnded(node, { ...report, startedAtMs, durationMs })
        if (report.state === 'failed' && !this.options.keepGoing) {
          this.stop(`${this.displayNameOf(node.name)} failed`)
        }
      }
      this.pump()
    })
  }

  /** Decides and runs one node; never rejects. */
  private async runNode(node: Node<TaskNames>, control: RunControl): Promise<Omit<TaskReport, 'rerunCount'>> {
    try {
      if (!node.isForcedToRun && node.definition.decideAtTurn) {
        const decision: Decision = await node.definition.decideAtTurn()
        if ('skipReason' in decision) {
          return { state: 'skipped', reason: decision.skipReason }
        }
        // Why it runs, when the decision says so, is the running node's reason, which onStateChange is told
        if (decision.runReason !== undefined) {
          node.report = { ...node.report, reason: decision.runReason }
        }
      }
      this.changed(node)
      const result: unknown = await node.definition.run(control)
      return { state: 'passed', result }
    } catch (error) {
      return control.stopSignal.aborted || control.killSignal.aborted
        ? { state: 'stopped', reason: this.stopReason ?? 'it was invalidated', thrownError: error }
        : { state: 'failed', thrownError: error }
    }
  }

  /**
   * Stops a running node as its stop mode allows: `wait` leaves it, `signal` asks and ends it after a time,
   * `signalAndWait` asks and leaves it, `kill` ends it.
   */
  private stopNode(node: Node<TaskNames>): void {
    const stopMode: StopMode = node.definition.stopMode ?? 'wait'
    if (stopMode === 'wait') {
      return
    }
    if (stopMode === 'signalAndWait') {
      node.stopController?.abort()
      return
    }
    if (stopMode === 'signal') {
      node.stopController?.abort()
      node.timers.push(
        setTimeout(() => {
          return this.killNode(node)
        }, this.options.stopGracePeriodMs ?? 10_000)
      )
      return
    }
    this.killNode(node)
  }

  private killNode(node: Node<TaskNames>): void {
    if (node.report.state !== 'running') {
      return
    }
    node.killController?.abort()
    node.timers.push(
      setTimeout(() => {
        if (node.report.state !== 'running') {
          return
        }
        this.runningCount--
        this.setEnded(node, { state: 'stopped', reason: 'it was ended and did not stop' })
        this.end(`${this.displayNameOf(node.name)} does not stop`)
      }, this.options.killGracePeriodMs ?? 5000)
    )
  }
}
