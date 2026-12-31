import type { StepMark } from '@bemoje/devkit/src/lib/steps/stepMarks'
import { minutesToMs } from '@bemoje/date/minutesToMs'
import { secondsToMs } from '@bemoje/date/secondsToMs'

/** Times the step that runs, by the marks of the script. */
export type StepLimit = {
  readonly follow: (mark: StepMark) => void
  readonly stop: () => void
}

/** Calls `onExceeded` with why once a step has run longer than its mark says it may. */
export function stepLimitOf(onExceeded: (why: string) => void): StepLimit {
  let timer: ReturnType<typeof setTimeout> | undefined
  const stop = () => {
    clearTimeout(timer)
  }
  return {
    follow: (mark) => {
      stop()
      if (mark.state === 'started') {
        timer = setTimeout(() => {
          onExceeded(`step ${mark.step} ran longer than ${limitWords(mark.limitMs)}`)
        }, mark.limitMs)
      }
    },
    stop,
  }
}

function limitWords(limitMs: number): string {
  const isInMinutes = limitMs % minutesToMs(1) === 0
  const count = limitMs / (isInMinutes ? minutesToMs(1) : secondsToMs(1))
  const unit = isInMinutes ? 'minute' : 'second'
  return `${count} ${unit}${count === 1 ? '' : 's'}`
}
