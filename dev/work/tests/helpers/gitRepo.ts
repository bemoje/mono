import type { RunGit } from '../../src/git/runGit'
import fs from 'node:fs'
import path from 'node:path'
import { runGit } from '../../src/git/runGit'

const AS_NOBODY = ['-c', 'user.name=t', '-c', 'user.email=t@localhost', '-c', 'commit.gpgsign=false'] as const

type GitRepo = {
  run: RunGit
  git: (...args: string[]) => string
  write: (file: string, text: string) => void
  commit: (...lines: string[]) => void
}

/** A real repository in `directory`, on `dev` with one commit: for a test of logic that depends on what git does. */
export function initGitRepo(directory: string): GitRepo {
  /** Git in `directory`, whatever directory it is asked to run in. */
  const run: RunGit = (args, _cwd, env) => {
    return runGit([...AS_NOBODY, ...args], directory, env)
  }
  const git = (...args: string[]) => {
    return run(args, directory).trim()
  }
  const write = (file: string, text: string) => {
    fs.writeFileSync(path.join(directory, file), text)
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
