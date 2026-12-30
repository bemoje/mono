import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { lintRepo } from '../lib/lint/lintRepo'

/**
 * `dk eslint`: lints the files whose lint result can have changed, fixing what it can, prints what ESLint reports, the
 * warnings to stderr (with `--debug`, and how many files it linted), and fails on an error alone.
 */
export async function eslintAction(ctx: RunContextOf<DevkitCommands['eslint']>): Promise<void> {
  const summary = await lintRepo()
  for (const file of summary.skipped) {
    ctx.logger.warn(`${file} is not linted: it is a link or behind one.`)
  }
  if (summary.errors) {
    ctx.logger.log(summary.errors)
  }
  if (summary.warnings) {
    ctx.logger.warn(summary.warnings)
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
