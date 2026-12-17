import { createFixtureRepo } from './createFixtureRepo'
import fs from 'fs-extra'
import os from 'os'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'

/**
 * Writes a git repository on the branch `main` to a temporary directory, for tests that need real git. Call `cleanup`
 * when done.
 *
 * @param files - The files to write, as `createFixtureRepo` takes them. Nothing is added or committed.
 * @returns
 * - `git`: runs git in the repo and gives its stdout.
 * - `commitAll`: adds everything and commits it.
 * - `write` and `remove`: a file of the repo, by its path from the root.
 * - `addUpstream`: pushes `main` to a bare repository of its own, which becomes the upstream. After a commit.
 */
export function createGitRepo(files: Record<string, string | object> = {}): {
  root: string
  git: (...args: string[]) => string
  commitAll: (message?: string) => void
  write: (file: string, content?: string) => void
  remove: (file: string) => void
  addUpstream: () => void
  cleanup: () => void
} {
  const { root, cleanup: removeRoot } = createFixtureRepo(files)
  const remotes: string[] = []
  const git = (...args: string[]): string => {
    const config = ['user.name=t', 'user.email=t@t', 'commit.gpgsign=false'].flatMap((setting) => {
      return ['-c', setting]
    })
    return String(runProgramSync('git', [...config, ...args], { cwd: root }).stdout)
  }
  git('init', '-q', '-b', 'main')
  return {
    root,
    git,
    commitAll: (message = 'commit') => {
      git('add', '-A')
      git('commit', '-q', '--allow-empty', '--allow-empty-message', '-m', message)
    },
    write: (file, content = '') => {
      fs.outputFileSync(upath.join(root, file), content)
    },
    remove: (file) => {
      fs.removeSync(upath.join(root, file))
    },
    addUpstream: () => {
      const remote = fs.mkdtempSync(upath.join(os.tmpdir(), 'git-upstream-'))
      remotes.push(remote)
      git('init', '-q', '--bare', remote)
      git('remote', 'add', 'origin', remote)
      git('push', '-q', '-u', 'origin', 'main')
    },
    cleanup: () => {
      removeRoot()
      for (const remote of remotes) {
        fs.removeSync(remote)
      }
    },
  }
}
