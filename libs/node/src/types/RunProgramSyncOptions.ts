import type { RunProgramOptions } from './RunProgramOptions'

/** The options of `runProgramSync`: those of `runProgram` that a program this process waits for can have. */
export type RunProgramSyncOptions = Pick<RunProgramOptions, 'cwd' | 'env' | 'stdio' | 'input' | 'throwOnFailure'>
