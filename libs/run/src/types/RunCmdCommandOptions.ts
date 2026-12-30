import type { RunBashCommandOptions } from './RunBashCommandOptions'
import type { Without } from '../internal/Without'
import type { WithoutIpcOptions } from '../internal/WithoutIpcOptions'

/** The options of a run of cmd code: those of a run of bash code, but those of an IPC channel. */
export type RunCmdCommandOptions = Without<RunBashCommandOptions, WithoutIpcOptions>
