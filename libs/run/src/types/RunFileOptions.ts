import type { RunProgramOptions } from './RunProgramOptions'
import type { Without } from '../internal/Without'

/** The options of `runFile`: those of `runProgram`, but `node`, which is run's to set by the file. */
export type RunFileOptions = Without<
  RunProgramOptions,
  {
    /** @deprecated Not taken: run decides by the file whether node starts it. */
    node?: never
  }
>
