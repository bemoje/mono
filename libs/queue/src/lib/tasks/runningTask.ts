/**
 * What a running task may ask of the run, through functions of the tool rather than parameters of its function (whose
 * parameters are its command-line arguments, P3): the signal that asks it to stop (design 6.4), and reporting what it
 * did to a state it declared in `changesState`. Called with no runner around, they do nothing: the signal never fires
 * and a report goes nowhere, so a function works the same whoever calls it (P2).
 */
import { AsyncLocalStorage } from 'node:async_hooks'
import type { PlainData } from './plainData'
import type { State } from './defineState'

/** What the executor running a task gives it: its stop signal, and where a report of a state's change goes. */
export interface RunningTask {
  readonly stopSignal: AbortSignal
  readonly reportStateChange: (stateName: string, reportedChange: PlainData) => void
}

const runningTaskStorage = new AsyncLocalStorage<RunningTask>()
const neverAbortedSignal = new AbortController().signal

/** Runs `work` as the running task that `runningTask` describes: what `work` calls of this file reaches that run. */
export function runAsTask<T>(runningTask: RunningTask, work: () => T): T {
  return runningTaskStorage.run(runningTask, work)
}

/**
 * The signal that asks the running task to stop, for a task that says it listens to it (`listensToStopSignal`): the
 * task looks at it where stopping is safe. Outside a run, it is a signal that never fires.
 */
export function taskStopSignal(): AbortSignal {
  return runningTaskStorage.getStore()?.stopSignal ?? neverAbortedSignal
}

/**
 * Says what the running task did to `state`, as plain data of the state's type: a task that reads the state with a
 * judgement (`whenChanged`) is asked whether this change matters to it. Only a state that the running task names in
 * `changesState` may be reported; any other ends the run (P7). A task may report a state more than once, or never:
 * having passed, it is taken to have changed every state it names. Outside a run, it does nothing.
 */
export function reportStateChange<Change extends PlainData>(state: State<Change>, change: NoInfer<Change>): void {
  runningTaskStorage.getStore()?.reportStateChange(state.name, change)
}
