import { ms } from 'enhanced-ms'

/**
 * Returns a function that returns the elapsed time since invokation.
 */
export function Timer(startTime: number = Date.now()): (endTime?: number) => string {
  return function (endTime: number = Date.now()): string {
    const duration = endTime - startTime
    if (duration === 0) {
      return '0ms'
    }
    const string = ms(duration, { useAbbreviations: true })
    return string ?? `${duration}ms`
  }
}
