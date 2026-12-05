import type { RunFileSyncOptions } from './RunFileSyncOptions'

/** The options of `runNpmBinSync`: those of `runFileSync`, and `of`, as `runNpmBin` takes it. */
export type RunNpmBinSyncOptions = RunFileSyncOptions & { of?: string }
