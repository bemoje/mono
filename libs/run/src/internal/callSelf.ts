import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import callNode from './callNode'

/**
 * The execa call that starts the script of this process again, by its node with its flags.
 *
 * @throws {Error} If this process runs no script.
 */
export default function callSelf<OptionsType extends Options | SyncOptions>(
  args: readonly string[],
  options: OptionsType
): { file: string; fileArguments: readonly string[]; options: OptionsType } {
  const script = process.argv[1]
  if (!script) {
    throw new Error('This process runs no script: there is nothing to start again.')
  }
  return callNode(script, args, options, process.execArgv)
}
