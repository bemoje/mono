/**
 * What a run leaves out of every task's files, unless it is given an `ignore` list of its own.
 */
export const defaultIgnore: readonly string[] = Object.freeze(['**/node_modules/**', '**/.git/**'])
