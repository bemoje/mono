import type { RunGit } from '../../src/git/runGit'
import fs from 'node:fs'
import path from 'node:path'
import { runGit } from '../../src/git/runGit'

const AS_NOBODY = ['-c', 'user.name=t', '-c', 'user.email=t@localhost', '-c', 'commit.gpgsign=false']

/** A real repository in `folder`, on `dev` with one commit: for a test of logic that depends on what git does. */
export function initGitRepo(folder: string) {
  /** Git in `folder`, whatever folder it is asked to run in. */
  const run: RunGit = (args, _cwd, env) => {
    return runGit([...AS_NOBODY, ...args], folder, env)
  }
  const git = (...args: string[]) => {
    return run(args, folder).trim()
  }
  const write = (file: string, text: string) => {
    fs.writeFileSync(path.join(folder, file), text)
  }
  /** Commits all there is, a commit with no change too, its message ending with `lines`. */
  const commit = (...lines: string[]) => {
    git('add', '--all')
    git('commit', '--allow-empty', '-m', ['s', '', ...lines].join('\n'))
  }
  git('init', '--quiet', '-b', 'dev')
  write('.gitignore', '.work/\n*.log\n')
  write('a.txt', 'one\n')
  commit()
  return { run, git, write, commit }
}
