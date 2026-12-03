import type { RunSyncOptions } from './RunSyncOptions'
import type { runSync } from '../runSync'

/** What `runSync(target, args, options)` returns for options of this type. */
export type RunSyncResult<OptionsType extends RunSyncOptions = RunSyncOptions> = ReturnType<
  typeof runSync<OptionsType>
>
