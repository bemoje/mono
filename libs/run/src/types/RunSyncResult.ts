import type { RunProgramSyncOptions } from './RunProgramSyncOptions'
import type { SyncOptions } from 'execa'
import type { SyncResult } from 'execa'

/** What a synchronous run with options of this type returns, the same for every synchronous function of run. */
export type RunSyncResult<OptionsType extends SyncOptions = RunProgramSyncOptions> = SyncResult<OptionsType>
