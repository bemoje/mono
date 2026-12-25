/** How long, as people read it: the summary's times and how long a task ran. */
export function formatDuration(durationMs: number): string {
  if (durationMs < 1000) {
    return `${Math.round(durationMs)} ms`
  }
  if (durationMs < 60_000) {
    return `${(durationMs / 1000).toFixed(1)} s`
  }
  const seconds = Math.round(durationMs / 1000)
  return `${Math.floor(seconds / 60)} min ${seconds % 60} s`
}

/**
 * How long ago, in one whole unit, as a reason says it ("passed 20 s ago"): seconds below a minute, minutes below an
 * hour, hours below a day, else days.
 */
export function formatAge(ageMs: number): string {
  const seconds = Math.floor(ageMs / 1000)
  if (seconds < 60) {
    return `${seconds} s`
  }
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) {
    return `${minutes} min`
  }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    return `${hours} h`
  }
  return `${Math.floor(hours / 24)} d`
}
