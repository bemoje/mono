import type { RunProgramOptions } from './RunProgramOptions'
import type { runProgram } from '../runProgram'

/** What `await runProgram(program, args, options)` gives for options of this type, as every function of run does. */
export type RunResult<OptionsType extends RunProgramOptions = RunProgramOptions> = Awaited<
  ReturnType<typeof runProgram<OptionsType>>
>
