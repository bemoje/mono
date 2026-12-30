import type { RunProgramOptions } from './RunProgramOptions'
import type { Without } from '../internal/Without'

/** The options of a run of a file: those of a run of a program, but the choice of node, which the file makes. */
export type RunFileOptions = Without<
  RunProgramOptions,
  {
    /** @deprecated Not taken: run decides by the file whether node starts it. */
    node?: never
  }
>
