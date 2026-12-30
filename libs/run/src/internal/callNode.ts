import type { Options } from 'execa'
import type { SyncOptions } from 'execa'

/**
 * The execa call that runs a JavaScript file, or code (`-e`), by execa's node option: the node of this process,
 * without this process's node options unless the caller gives them (execa's default is `process.execArgv`), after
 * `loaderOptions`. With no IPC channel unless the caller asks for one, or for input over it or a graceful cancel,
 * which need it (execa's default with its node option is one): it keeps this process running, and the child may take
 * `process.send` for a worker's.
 */
export function callNode<OptionsType extends Options | SyncOptions>(
  file: string,
  args: readonly string[],
  options: OptionsType,
  loaderOptions: readonly string[]
): { file: string; fileArguments: readonly string[]; options: OptionsType } {
  const nodeOptions = [...loaderOptions, ...(options.nodeOptions ?? [])]
  const { ipcInput, gracefulCancel } = options as Options
  const ipc = options.ipc ?? (ipcInput !== undefined || gracefulCancel === true)
  return { file, fileArguments: args, options: { ...options, node: true, nodeOptions, ipc } }
}
