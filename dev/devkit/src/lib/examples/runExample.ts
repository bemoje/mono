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
 * directory given. When it worked it is removed, and so are the directories it leaves empty.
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
  // Examples run at once share a directory, so no await between making it and
  // writing into it, or between finding it empty and removing it
  fs.outputFileSync(program, exampleProgramOf(example.text, example.specifier))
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
  fs.removeSync(program)
  const parentDirpath = upath.dirname(program)
  removeWhenEmpty(root, parentDirpath)
  removeWhenEmpty(root, upath.dirname(parentDirpath))
  return run.all
}

function removeWhenEmpty(root: string, dirpath: string) {
  if (fs.readdirSync(dirpath).length === 0) {
    fs.rmdirSync(resolveRemovable(root, dirpath))
  }
}
