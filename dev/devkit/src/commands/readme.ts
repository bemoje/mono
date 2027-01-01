import { CheckFailedError } from '../lib/CheckFailedError'
import type { DevkitCommands } from '../lib/DevkitCommands'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { RunContext } from '@bemoje/cli/RunContext'
import type { RunContextOf } from '@bemoje/cli/RunContextOf'
import { exitCodeOfRun } from '../repo/run/exitCodeOfRun'
import fs from 'fs-extra'
import { getColorEnv } from '@bemoje/node/getColorEnv'
import { getRepoRootDirpath } from '../repo/workspaces/getRepoRootDirpath'
import { limitAsync } from 'es-toolkit/array/limitAsync'
import { loadRepoGlobs } from '../repo/config/loadRepoGlobs'
import { renderReadmes } from '../lib/readme/renderReadmes'
import { resolveWritable } from '../repo/files/resolveWritable'
import { runNpmBin } from '@bemoje/run/runNpmBin'

// each is a process of its own
const PRETTIERS_AT_ONCE = 8

/**
 * Writes the READMEs that devkit writes, their parts between generated tags, each as Prettier formats it, and each only
 * when it is not so already: the command of that name. With `--check` it writes none. It warns of each problem of the
 * config of the repo: what it cannot take is left out of the lists.
 *
 * @throws With `--check`, naming each README that is out of date.
 * @throws When prettier fails, with the exit code that prettier gave, after it has printed what
 * prettier wrote to stderr.
 */
export async function readmeAction({ opts, logger }: RunContextOf<DevkitCommands['readme']>): Promise<void> {
  for (const { message } of (await loadRepoGlobs()).problems) {
    logger.warn(message)
  }
  const { cli } = await import('../cli')
  const format = limitAsync(formatAsPrettierDoes, PRETTIERS_AT_ONCE)
  const readmes = await Promise.all(
    [...(await renderReadmes(renderCommandList(cli)))].map(async ([file, rendered]) => {
      return { file, formatted: await format(file, rendered, logger) }
    })
  )
  const outdated: string[] = []
  for (const { file, formatted } of readmes) {
    const current = fs.existsSync(file) ? await fs.readFile(file, 'utf8') : undefined
    if (current === formatted) {
      continue
    }
    outdated.push(file)
    if (!opts.check) {
      await fs.outputFile(resolveWritable(getRepoRootDirpath(), file), formatted)
      logger.log(file)
    }
  }
  if (opts.check && outdated.length) {
    throw new CheckFailedError(
      `Out of date: ${outdated.join(', ')}. Run yarn dk readme, and commit what it writes.`
    )
  }
}

// The subcommands of a command as a list, those below a command nested under
// it, each with its summary, or the first line of its description. A hidden
// command is left out.
function renderCommandList({ commands }: Pick<ICommand, 'commands'>, depth = 0): string {
  return Object.values(commands)
    .filter(({ hideFromHelp }) => {
      return !hideFromHelp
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

// A README as Prettier formats it at its path, with the config of the repo,
// without writing it: given on stdin (`--stdin-filepath`). When prettier fails,
// it prints what it wrote to stderr and throws with its exit code.
async function formatAsPrettierDoes(file: string, text: string, logger: RunContext['logger']): Promise<string> {
  const result = await runNpmBin('prettier', ['--stdin-filepath', file], {
    input: text,
    stripFinalNewline: false,
    env: getColorEnv(),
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
