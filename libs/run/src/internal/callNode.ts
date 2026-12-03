import type { Options } from 'execa'
import type { SyncOptions } from 'execa'

/**
 * The execa call that runs a JavaScript file, or code (`-e`), by execa's `node` option: the node of this process,
 * without its `nodeOptions` unless the caller gives them (execa's default is `process.execArgv`), after `loaderOptions`.
 */
export default function callNode<OptionsType extends Options | SyncOptions>(
  file: string,
  args: readonly string[],
  options: OptionsType,
  loaderOptions: readonly string[]
): { file: string; fileArguments: readonly string[]; options: OptionsType } {
  const nodeOptions = [...loaderOptions, ...(options.nodeOptions ?? [])]
  return { file, fileArguments: args, options: { ...options, node: true, nodeOptions } }
}
