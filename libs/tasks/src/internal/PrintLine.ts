/** Where a run's lines go: a line, and the stream it is for. */
export type PrintLine = (line: string, stream: 'stdout' | 'stderr') => void
