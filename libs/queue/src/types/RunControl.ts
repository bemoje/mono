/** What a running task is given to learn that it is to end. */
export interface RunControl {
  /** Aborted to ask the task to stop where that is safe. */
  readonly stopSignal: AbortSignal
  /** Aborted to say that the task is being ended now. */
  readonly killSignal: AbortSignal
}
