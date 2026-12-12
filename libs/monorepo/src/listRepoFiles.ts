import fs from 'node:fs'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'

/**
 * The files of a repo as git sees them, as paths from the root, sorted: those it holds and those it does not hold yet
 * and does not ignore (`git ls-files --cached --others --exclude-standard`), each that is there on disk. A file that git
 * holds and .gitignore names is among them; one only on disk that git ignores is not. Empty outside a git repository.
 * What the tags of a repo are asked of when every file is needed (`dk report repo`, `platform-check`).
 *
 * @param root - The repo root.
 * @param options.isHeld - Only the files git holds (`--cached`): whether git holds a file is a question of this list.
 */
export function listRepoFiles(root: string, options: { isHeld?: boolean } = {}): string[] {
  // git cannot be started in a folder that is not there
  if (!fs.existsSync(root)) {
    return []
  }
  const which = options.isHeld ? ['--cached'] : ['--cached', '--others', '--exclude-standard']
  // Outside a git repository git fails, and writes nothing to stdout
  const { stdout } = runProgramSync('git', ['ls-files', '-z', ...which], {
    cwd: root,
    reject: false,
    stripFinalNewline: false,
  })
  return [...new Set(stdout.split('\0'))]
    .filter((file) => {
      return file && fs.existsSync(upath.join(root, file))
    })
    .sort()
}
