/**
 * Logger interface defining methods for different log levels.
 */
export interface Logger {
  start: (...args: unknown[]) => void
  done: (...args: unknown[]) => void
  info: (...args: unknown[]) => void
  log: (...args: unknown[]) => void
  warn: (...args: unknown[]) => void
  error: (...args: unknown[]) => void
  debug: (...args: unknown[]) => void
}
