import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import findProgramOnPathOfChild from './findProgramOnPathOfChild'
import fs from 'node:fs'
import path from 'node:path'

/**
 * The bash or sh of Git for Windows, found from the git on the PATH (`<Git>\cmd\git.exe` or `<Git>\bin\git.exe`):
 * `<Git>\bin\<name>.exe`, which sets up Git Bash's environment, or else `<Git>\usr\bin\<name>.exe`. A plain `bash` on
 * the PATH of Windows is often WSL's launcher, which runs in another system.
 *
 * @throws {Error} If no git is on the PATH, or it has no such shell.
 */
export default function findBashOfGitForWindows(name: 'bash' | 'sh', options: Options | SyncOptions): string {
  const git = findProgramOnPathOfChild('git', options)
  if (!git) {
    throw new Error(`${name} code runs on Windows by the ${name} of Git for Windows, and no git is on the PATH.`)
  }
  for (let folder = path.dirname(git), level = 0; level < 3; folder = path.dirname(folder), level++) {
    const shell = [path.join(folder, 'bin', `${name}.exe`), path.join(folder, 'usr', 'bin', `${name}.exe`)].find(
      (file) => {
        return fs.existsSync(file)
      }
    )
    if (shell) {
      return shell
    }
  }
  throw new Error(
    `${name} code runs on Windows by the ${name} of Git for Windows, and the git at ${git} has none.`
  )
}
