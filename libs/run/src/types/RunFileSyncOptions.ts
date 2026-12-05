import type { RunProgramSyncOptions } from './RunProgramSyncOptions'

/** The options of `runFileSync`: those of `runProgramSync`, but `node`, which is run's to set by the file. */
export type RunFileSyncOptions = RunProgramSyncOptions & { node?: never }
