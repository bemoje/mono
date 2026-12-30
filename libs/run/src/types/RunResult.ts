import type { RunProgramOptions } from './RunProgramOptions'
import type { runProgram } from '../runProgram'

/** What awaiting a run with options of this type gives, the same for every function of run. */
export type RunResult<OptionsType extends RunProgramOptions = RunProgramOptions> = Awaited<
  ReturnType<typeof runProgram<OptionsType>>
>
