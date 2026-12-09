import type { RunFileOptions } from './RunFileOptions'
import type { Without } from '../internal/Without'
import type { WithoutIpcOptions } from '../internal/WithoutIpcOptions'
import type { WithoutNodeChildOptions } from '../internal/WithoutNodeChildOptions'

/**
 * The options of `runPkgScript`: those of `runFile`, but `nodePath`, `nodeOptions` and the options of an IPC channel.
 */
export type RunPkgScriptOptions = Without<RunFileOptions, WithoutNodeChildOptions & WithoutIpcOptions>
