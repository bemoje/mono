import type { RunOptions } from './RunOptions'
import type { run } from '../run'

/** What `await run(target, args, options)` gives for options of this type. */
export type RunResult<OptionsType extends RunOptions = RunOptions> = Awaited<ReturnType<typeof run<OptionsType>>>
