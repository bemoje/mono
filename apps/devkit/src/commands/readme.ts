import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { RunContext } from '@bemoje/cli/RunContext'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { exitCodeOfRun } from '@bemoje/monorepo/exitCodeOfRun'
import fs from 'fs-extra'
import { loadRepoGlobs } from '@bemoje/monorepo/loadRepoGlobs'
import { renderReadmes } from '@bemoje/monorepo/renderReadmes'
import { runNpmBin } from '@bemoje/run/runNpmBin'

/**
 * Writes the READMEs that devkit writes (`renderReadmes`): the parts of the root README.md between their generated
 * tags, and the list of the exports into the README of each lib, each as Prettier formats it, and each only when it is
 * not so already: the command `readme`. It warns of each problem of repo.config.ts (`loadRepoGlobs`): what it cannot
 * take is left out of the lists.
 *
 * @throws {CheckFailedError} When prettier fails, with the exit code that prettier gave, after it has printed what
 * prettier wrote to stderr.
 */
export async function readmeAction({ logger }: RunContextOf<DevkitCommands['readme']>): Promise<void> {
  for (const { message } of (await loadRepoGlobs()).problems) {
    logger.warn(message)
  }
  const { cli } = await import('../cli')
  for (const [file, rendered] of await renderReadmes(renderCommandList(cli))) {
    const current = fs.existsSync(file) ? await fs.readFile(file, 'utf8') : undefined
    const formatted = await formatAsPrettierDoes(file, rendered, logger)
    if (current !== formatted) {
      await fs.outputFile(file, formatted)
      logger.log(file)
    }
  }
}

/**
 * The subcommands of a command as a list, those below a command nested under it, each with its summary, or the first
 * line of its description. A hidden command is left out.
 */
function renderCommandList({ commands }: Pick<ICommand, 'commands'>, depth = 0): string {
  return Object.values(commands)
    .filter(({ hidden }) => {
      return !hidden
    })
    .flatMap((command) => {
      const about = command.summary || command.description.split('\n')[0]
      return [
        `${'  '.repeat(depth)}- \`${command.name}\`${about ? ` - ${about}` : ''}`,
        renderCommandList(command, depth + 1),
      ]
    })
    .filter(Boolean)
    .join('\n')
}

/**
 * A README as Prettier formats it at its path, with the config of the repo, without writing it: given on stdin
 * (`--stdin-filepath`).
 *
 * @throws {CheckFailedError} When prettier fails, with its exit code, after printing what it wrote to stderr.
 */
async function formatAsPrettierDoes(file: string, text: string, logger: RunContext['logger']): Promise<string> {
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
