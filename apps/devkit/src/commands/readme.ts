import { CheckFailedError } from '../lib/CheckFailedError'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import { exitCodeOfRun } from '../lib/exitCodeOfRun'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { renderReadmes } from '../lib/renderReadmes'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import upath from 'upath'

/**
 * Writes the READMEs that devkit writes (`renderReadmes`): the parts of the root README.md between their generated
 * tags, and the list of the exports into the README of each lib, each as Prettier formats it, and each only when it is
 * not so already: the command `readme`.
 *
 * @param log - Where it prints: each README it wrote, and its `error`.
 * @throws {CheckFailedError} When prettier fails, with the exit code that prettier gave, after it has printed what
 * prettier wrote to stderr.
 */
export async function buildReadme(log: ConsoleLike): Promise<void> {
  const root = getRepoRootDirpath()
  for (const [file, rendered] of await renderReadmes(log.warn)) {
    const filepath = upath.join(root, file)
    const current = fs.existsSync(filepath) ? await fs.readFile(filepath, 'utf8') : undefined
    const formatted = await formatAsPrettierDoes(root, file, rendered, log)
    if (current !== formatted) {
      await fs.outputFile(filepath, formatted)
      log.log(file)
    }
  }
}

/**
 * A README as Prettier formats it at its path, with the config of the repo, without writing it: given on stdin
 * (`--stdin-filepath`).
 *
 * @throws {CheckFailedError} When prettier fails, with its exit code, after printing what it wrote to stderr.
 */
async function formatAsPrettierDoes(root: string, file: string, text: string, log: ConsoleLike): Promise<string> {
  const result = await runNpmBin('prettier', ['--stdin-filepath', file], {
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
