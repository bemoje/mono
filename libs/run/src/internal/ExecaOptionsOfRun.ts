import type { RunProgramOptions } from '../types/RunProgramOptions'

/** The options as execa takes them, with `stdin: 'ignore'` where the caller did not say what the child reads. */
export type ExecaOptionsOfRun<OptionsType extends RunProgramOptions> =
  Extract<keyof OptionsType, 'stdin' | 'stdio' | 'input' | 'inputFile'> extends never
    ? OptionsType & { stdin: 'ignore' }
    : OptionsType
