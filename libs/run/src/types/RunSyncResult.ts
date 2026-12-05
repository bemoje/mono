import type { RunProgramSyncOptions } from './RunProgramSyncOptions'
import type { SyncOptions } from 'execa'
import type { SyncResult } from 'execa'

/** What `runProgramSync(program, args, options)` returns for options of this type, as every function of run does. */
export type RunSyncResult<OptionsType extends SyncOptions = RunProgramSyncOptions> = SyncResult<OptionsType>
