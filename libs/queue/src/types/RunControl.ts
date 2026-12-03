/**
 * What a running task is given: `stopSignal` is aborted to ask it to stop where that is safe, and `killSignal` is
 * aborted to say that it is being ended now.
 */
export interface RunControl {
  readonly stopSignal: AbortSignal
  readonly killSignal: AbortSignal
}
