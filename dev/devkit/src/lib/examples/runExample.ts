import type { Example } from './Example'
import { describeFailedRun } from '../../repo/run/describeFailedRun'
import { exampleCodeOf } from './exampleCodeOf'
import { exampleProgramOf } from './exampleProgramOf'
import fs from 'fs-extra'
import { getColorEnv } from '@bemoje/node/getColorEnv'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import { resolveRemovable } from '../../repo/files/resolveRemovable'
import { runFile } from '@bemoje/run/runFile'
import upath from 'upath'

const TIMEOUT_MS = 60_000

/**
 * Runs an example from the root as a program of its own, a file in the
 * directory given, which is removed when it worked.
 *
 * @returns What it printed.
 * @throws When it failed, with what it printed.
 */
export async function runExample(example: Example, programsDirpath: string): Promise<string> {
  // Also what the build does with it: fail here first
  exampleCodeOf(example.text)
  const root = getRepoRootDirpath()
  const lib = example.file.split('/')[1]!
  const program = resolveRemovable(root, upath.join(programsDirpath, lib, `${example.name}.ts`))
  await fs.outputFile(program, exampleProgramOf(example.text, example.specifier))
  const run = await runFile(program, [], {
    cwd: root,
    env: getColorEnv(),
    all: true,
    reject: false,
    timeout: TIMEOUT_MS,
  })
  if (run.failed) {
    throw new Error(`${upath.relative(root, program)} ${describeFailedRun(run)}\n${run.all}`)
  }
  await fs.remove(program)
  return run.all
}
