import { secondsToMs } from '@bemoje/date/secondsToMs'
import { toError } from '@bemoje/fn/toError'

// How long a script that was stopped may take to end before it is let go
const STOP_MAX_MS = secondsToMs(10)
// How long what a script left running may hold its output open once it exited
const LEFTOVER_MAX_MS = secondsToMs(5)

/** How a script ended: by its exit code, or by a signal. */
export type ScriptEnd = { readonly exitCode?: number; readonly signal?: NodeJS.Signals }

/** A script that runs: when it ends, how to stop it with every process it started, and how to let go of it. */
export type StartedScript = {
  /** When the script has ended, and its output with it. */
  readonly ended: Promise<ScriptEnd>
  readonly stop: () => void
  /** Drops its output and waits for it no more, so that this process can end whatever still runs. */
  readonly letGo: () => void
}

/** How the wait for a script ended. */
export type ScriptOutcome = {
  /** Empty when it was let go before its own process exited. */
  readonly end: ScriptEnd
  /** It did not end when stopped: something of it may still be alive. */
  readonly isLetGo: boolean
}

/** A wait for a script that a stop bounds: it ends, whatever the stop does. */
export type ScriptWatch = {
  readonly outcome: Promise<ScriptOutcome>
  /** Stops the script; one that has not ended a while after the first stop is let go. */
  readonly stop: () => void
  /** Told that the script's own process exited: what still holds its output a while after is stopped. */
  readonly exited: (end: ScriptEnd) => void
}

/** Waits for a script that was started. A stop that throws is said by `warn`. */
export function watchScript(script: StartedScript, warn: (text: string) => void): ScriptWatch {
  const givenUp = Promise.withResolvers<ScriptOutcome>()
  let exit: ScriptEnd = {}
  let leftover: ReturnType<typeof setTimeout> | undefined
  let stopping: ReturnType<typeof setTimeout> | undefined
  let isOver = false

  function stop(): void {
    if (isOver) {
      return
    }
    stopping ??= setTimeout(() => {
      script.letGo()
      givenUp.resolve({ end: exit, isLetGo: true })
    }, STOP_MAX_MS)
    try {
      script.stop()
    } catch (error) {
      warn(`The script is not stopped: ${toError(error).message}`)
    }
  }

  const ended = script.ended.then((end) => {
    return { end, isLetGo: false }
  })
  return {
    stop,
    exited: (end) => {
      if (!isOver) {
        exit = end
        leftover = setTimeout(stop, LEFTOVER_MAX_MS)
      }
    },
    outcome: Promise.race([ended, givenUp.promise]).finally(() => {
      isOver = true
      clearTimeout(leftover)
      clearTimeout(stopping)
    }),
  }
}
