import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { lintRepo } from '../lib/lint/lintRepo'

/**
 * `dk eslint`: lints the files whose lint result can have changed, fixing what it can, prints what ESLint reports (with
 * `--debug`, and how many files it linted), and fails on an error.
 */
export async function eslintAction(ctx: RunContextOf<DevkitCommands['eslint']>): Promise<void> {
  const summary = await lintRepo()
  if (summary.output) {
    ctx.logger.log(summary.output)
  }
  if (ctx.opts.debug) {
    ctx.logger.debug(`${summary.linted} of ${summary.files} files linted.`)
  }
  if (summary.errorCount) {
    throw new CheckFailedError(
      `ESLint found ${summary.errorCount === 1 ? 'an error' : `${summary.errorCount} errors`}.`
    )
  }
}
