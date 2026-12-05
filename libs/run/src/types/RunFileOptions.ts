import type { RunProgramOptions } from './RunProgramOptions'

/** The options of `runFile`: those of `runProgram`, but `node`, which is run's to set by the file. */
export type RunFileOptions = RunProgramOptions & { node?: never }
