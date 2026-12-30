import type { SeenMark } from './SeenMark'

/** The marks of what was seen, by the name of the workspace. */
export type SeenMarks = Record<string, SeenMark[]>
