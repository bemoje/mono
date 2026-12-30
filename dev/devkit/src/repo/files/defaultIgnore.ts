/**
 * What a search for files by globs leaves out, unless it is given an ignore list of its own.
 */
export const defaultIgnore: readonly string[] = Object.freeze(['**/node_modules/**', '**/.git/**'])
