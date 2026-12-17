import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import type { RunContextAny } from '@bemoje/cli/RunContextAny'
import { exitCodeOfRun } from '../lib/exitCodeOfRun'
import fs from 'fs-extra'
import { renderReadmes } from '../lib/renderReadmes'
import { runNpmBin } from '@bemoje/run/runNpmBin'

/**
 * Writes the READMEs that devkit writes (`renderReadmes`): the parts of the root README.md between their generated
 * tags, and the list of the exports into the README of each lib, each as Prettier formats it, and each only when it is
 * not so already: the command `readme`.
 *
 * @param ctx - Its logger prints each README it wrote, and its `error`.
 * @throws {CheckFailedError} When prettier fails, with the exit code that prettier gave, after it has printed what
 * prettier wrote to stderr.
 */
export async function buildReadme(ctx: RunContextOf<DevkitCommands['readme']>): Promise<void> {
  const { logger } = ctx
  for (const [file, rendered] of await renderReadmes(logger.warn)) {
    const current = fs.existsSync(file) ? await fs.readFile(file, 'utf8') : undefined
    const formatted = await formatAsPrettierDoes(file, rendered, ctx)
    if (current !== formatted) {
      await fs.outputFile(file, formatted)
      logger.log(file)
    }
  }
}

/**
 * A README as Prettier formats it at its path, with the config of the repo, without writing it: given on stdin
 * (`--stdin-filepath`).
 *
 * @throws {CheckFailedError} When prettier fails, with its exit code, after printing what it wrote to stderr.
 */
async function formatAsPrettierDoes(file: string, text: string, { logger }: RunContextAny): Promise<string> {
  const result = await runNpmBin('prettier', ['--stdin-filepath', file], {
    input: text,
    stripFinalNewline: false,
    reject: false,
  })
  if (result.failed) {
    logger.error(result.stderr)
    throw new CheckFailedError(
      `prettier could not format ${file} (exit code ${exitCodeOfRun(result)}).`,
      exitCodeOfRun(result)
    )
  }
  return result.stdout
}
