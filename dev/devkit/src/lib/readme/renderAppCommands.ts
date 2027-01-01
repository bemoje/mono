import repo from '../../../../../repo.config.ts'
import { fileURLToPath } from 'node:url'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../../repo/workspaces/getRepoRootDirpath'
import os from 'node:os'
import { pick } from 'es-toolkit/object/pick'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { runProgram } from '@bemoje/run/runProgram'
import upath from 'upath'

// what Windows starts node with, and where tsx has its cache
const VARIABLES_OF_NODE = ['SystemRoot', 'TEMP', 'TMP', 'TMPDIR'] as const

/**
 * The help of every command of an app, for its README. The app is handed an empty temp directory as its home and app
 * data, and no variable of this process but those that node needs: no config, data or setting of the machine is read, and
 * none is written.
 */
export async function renderAppCommands(appPath: string): Promise<string> {
  const printer = fileURLToPath(new URL('./printCommandsHelp.ts', import.meta.url))
  const commandTree = upath.join(appPath, repo.workspace.src, repo.workspace.commandTree)
  const emptyDirpath = await fs.mkdtemp(upath.join(os.tmpdir(), 'devkit-readme-'))
  try {
    const { stdout } = await runProgram(process.execPath, ['--import', 'tsx', printer, commandTree], {
      cwd: getRepoRootDirpath(),
      env: {
        ...pick(process.env, VARIABLES_OF_NODE),
        APPDATA: emptyDirpath,
        HOME: emptyDirpath,
        USERPROFILE: emptyDirpath,
      },
      extendEnv: false,
    })
    return stdout
  } finally {
    await removeWhenFree(emptyDirpath)
  }
}
