/**
 * How the result of a task depends on its input files: `'file'`, on each file alone (it works on the changed files
 * only); `'related'`, on each file and what it imports, directly or through others (it works on the input files of
 * which the file or something it imports changed, found with the import graph the run is given; without one it is as
 * `'whole'`); `'whole'`, on all of them (any change means all of it).
 */
export type Granularity = 'file' | 'related' | 'whole'
