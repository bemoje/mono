/** The seconds since a time of the clock of performance, which is in milliseconds. */
export function secondsSince(started: number): number {
  return (performance.now() - started) / 1000
}
