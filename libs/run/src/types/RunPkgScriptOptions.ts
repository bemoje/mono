import type { RunFileOptions } from './RunFileOptions'
import type { Without } from '../internal/Without'
import type { WithoutIpcOptions } from '../internal/WithoutIpcOptions'
import type { WithoutNodeChildOptions } from '../internal/WithoutNodeChildOptions'

/**
 * The options of a run of a script of the package.json: those of a run of a file, but the path of node, its options
 * and those of an IPC channel.
 */
export type RunPkgScriptOptions = Without<RunFileOptions, WithoutNodeChildOptions & WithoutIpcOptions>
