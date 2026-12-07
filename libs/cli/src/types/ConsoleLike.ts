/** What a command logs with: `console`, or a logger of the same methods (`setLogger`). */
export type ConsoleLike = Pick<Console, 'log' | 'info' | 'warn' | 'error' | 'debug'>
