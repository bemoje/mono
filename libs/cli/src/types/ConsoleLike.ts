/** What a command can log with: `console`, or a logger with the same methods. */
export type ConsoleLike = Pick<Console, 'log' | 'info' | 'warn' | 'error' | 'debug'>
