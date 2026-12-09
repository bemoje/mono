import type { RunBashCommandOptions } from './RunBashCommandOptions'
import type { Without } from '../internal/Without'
import type { WithoutIpcOptions } from '../internal/WithoutIpcOptions'

/** The options of `runCmdCommand`: those of `runBashCommand`, but the options of an IPC channel. */
export type RunCmdCommandOptions = Without<RunBashCommandOptions, WithoutIpcOptions>
