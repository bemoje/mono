import type { GlobScope } from './GlobScope'

/**
 * Files of a task: globs from the root, or a function of the scope that gives them. A leading `!` excludes. A glob
 * may be absolute, for files outside the root. A glob without wildcards that names a folder names everything in it
 * (`src` is `src/**`). Where the file system finds a path whatever its case, so do the globs.
 */
export type FileGlobs = readonly string[] | ((scope: GlobScope) => readonly string[])
