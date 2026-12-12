import type { Options } from 'execa'
import type { SyncOptions } from 'execa'

/**
 * The options with `stdin: 'ignore'` where the caller did not say what the child reads (`stdin`, `stdio`, `input`,
 * `inputFile`): a child that reads its input would otherwise wait forever on execa's default, a pipe left open.
 */
export default function ignoreStdinUnlessInputIsGiven<OptionsType extends Options | SyncOptions>(
  options: OptionsType
): OptionsType {
  const isInputGiven = ['stdin', 'stdio', 'input', 'inputFile'].some((name) => {
    return name in options
  })
  return isInputGiven ? options : { ...options, stdin: 'ignore' }
}
