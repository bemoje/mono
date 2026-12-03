import { ExecaError } from 'execa'
import type { Options } from 'execa'
import type { ResultPromise } from 'execa'
import { execa } from 'execa'

/**
 * A subprocess for a `cancelSignal` that is aborted before the start: nothing is started, and it settles as execa
 * settles a run that was canceled (execa itself would start the child, then end it).
 *
 * The subprocess is execa's for a child that did not start, with the empty output its options give: a null byte in
 * `argv0` makes node refuse the spawn before anything starts.
 */
export default function settleAsCanceledWithoutStartingTheChild(
  file: string,
  fileArguments: readonly string[],
  options: Options
): ResultPromise {
  const reason: unknown = options.cancelSignal?.reason
  const neverStarted = execa(file, fileArguments, {
    ...options,
    argv0: '\0',
    cancelSignal: undefined,
    gracefulCancel: false,
    reject: false,
    verbose: 'none',
  })
  const settled = neverStarted.then((notStarted) => {
    const { code: _, ...result } = notStarted as ExecaError
    const originalMessage = String((reason as Error | undefined)?.message ?? reason)
    const message = `Command was canceled: ${result.escapedCommand}\n${originalMessage}`
    const canceled = new (ExecaError as unknown as ErrorConstructor)(message, { cause: reason })
    const code = (reason as { code?: unknown } | undefined)?.code
    Object.assign(canceled, result, { shortMessage: message, originalMessage, isCanceled: true })
    Object.assign(canceled, typeof code === 'string' ? { code } : {})
    if (options.reject === false) {
      return canceled
    }
    throw canceled
  })
  return Object.assign(settled, neverStarted) as unknown as ResultPromise
}
