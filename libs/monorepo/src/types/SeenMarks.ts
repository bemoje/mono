import type { SeenMark } from './SeenMark'

/** The marks in .changeset/seen.json, by the name of the workspace. */
export type SeenMarks = Record<string, SeenMark[]>
