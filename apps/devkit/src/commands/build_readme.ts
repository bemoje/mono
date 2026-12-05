import { CheckFailedError } from '../lib/CheckFailedError'
import type { Logger } from '@bemoje/node/Logger'
import { checkFailureToExitCode } from '../lib/checkFailureToExitCode'
import { exitCodeOfRun } from '../lib/exitCodeOfRun'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { renderReadmes } from '../lib/renderReadmes'
import { runRepoProgram } from '@bemoje/monorepo/runRepoProgram'
import upath from 'upath'

/**
 * The command `build-readme`: `buildReadme`, and when a check fails the exit code it gives. Nothing more is printed for
 * a failure than `buildReadme` has printed.
 */
export async function buildReadmeAction(_opts: unknown, { logger }: { logger: Logger }) {
  await checkFailureToExitCode(() => buildReadme(logger))
}

/**
 * Writes the READMEs that devkit writes (`renderReadmes`): the root README.md from its template, and the list of the
 * exports into the README of each lib, each as Prettier formats it, and each only when it is not so already. It sets no
 * exit code.
 *
 * @param log - Where it prints: each README it wrote, and its `error`.
 * @param options.isFix - Default true. When false, it writes nothing, and fails naming each README that is not as it
 * would be written.
 * @throws {CheckFailedError} Without fix, naming each README that is not as it would be written, and how to write it.
 * When prettier fails, with the exit code that prettier gave, after it has printed what prettier wrote to stderr.
 * @throws {Error} When the READMEs cannot be rendered, e.g. when there is no coverage summary.
 */
export async function buildReadme(
  log: Logger,
  { isFix = true }: { readonly isFix?: boolean } = {}
): Promise<void> {
  const root = getRepoRootDirpath()
  const stale: string[] = []
  for (const [file, rendered] of await renderReadmes(log.warn)) {
    const filepath = upath.join(root, file)
    const current = fs.existsSync(filepath) ? await fs.readFile(filepath, 'utf8') : undefined
    const formatted = await formatAsPrettierDoes(root, file, rendered, log)
    if (current === formatted) {
      continue
    }
    stale.push(file)
    if (isFix) {
      await fs.outputFile(filepath, formatted)
      log.log(file)
    }
  }
  if (!isFix && stale.length) {
    stale.forEach((file) => log.error(file))
    throw new CheckFailedError(
      `These READMEs are not as they are written from the template and the exports of the libs:\n${stale.join('\n')}\nWrite them with \`yarn dk run readme --fix\`, or \`yarn prepush\`.`
    )
  }
}

/**
 * A README as Prettier formats it at its path, with the config of the repo, without writing it: given on stdin
 * (`--stdin-filepath`). Prettier is started as the repo declares it (`runRepoProgram`).
 *
 * @throws {CheckFailedError} When prettier fails, with its exit code, after printing what it wrote to stderr.
 */
async function formatAsPrettierDoes(root: string, file: string, text: string, log: Logger): Promise<string> {
  const result = await runRepoProgram('prettier', ['--stdin-filepath', file], {
    cwd: root,
    input: text,
    stripFinalNewline: false,
    reject: false,
  })
  if (result.failed) {
    log.error(result.stderr)
    throw new CheckFailedError(
      `prettier could not format ${file} (exit code ${exitCodeOfRun(result)}).`,
      exitCodeOfRun(result)
    )
  }
  return result.stdout
}
