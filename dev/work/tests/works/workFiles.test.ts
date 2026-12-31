import type { Commit } from '../../src/works/commits'
import { commitsByHandle } from '../../src/works/commits'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { filesOfCommitsWithCounts } from '../../src/works/workFiles'
import { filesOfWorktree } from '../../src/works/workFiles'
import fs from 'node:fs'
import { initGitRepo } from '../helpers/gitRepo'
import { it } from 'vitest'
import path from 'node:path'
import { readCommits } from '../../src/works/commits'
import { readGitBy } from '../../src/git/readGit'
import { runGit } from '../../src/git/runGit'
import { useTempRepo } from '../helpers/tempRepo'
import { worktreePathOf } from '../../src/git/worktrees'
import { writeFileIn } from '../helpers/tempRepo'

const repo = useTempRepo()
const HANDLE = 'w-1-files'
const readGit = readGitBy(runGit)

describe(filesOfWorktree.name, () => {
  it(
    "should give a worktree's files with what each gained and lost, committed or not, and those not tracked",
    { timeout: 60_000 },
    async () => {
      const { git, write, commit } = initGitRepo(repo.path)
      write('gone.txt', 'x\ny\n')
      write('edited.txt', 'one\ntwo\n')
      commit()
      const worktree = worktreePathOf(repo.path, HANDLE)
      git('worktree', 'add', '--quiet', '-b', HANDLE, worktree, 'dev')
      const inWorktree = (...args: string[]) => {
        return git('-C', worktree, ...args)
      }
      writeFileIn(worktree, 'a.txt', 'one\nmore\nand more\n')
      fs.rmSync(path.join(worktree, 'gone.txt'))
      inWorktree('add', '--all')
      inWorktree('commit', '--quiet', '-m', 's')
      writeFileIn(worktree, 'edited.txt', 'one\n')
      writeFileIn(worktree, 'new.txt', 'a\nb\nc\n')
      writeFileIn(worktree, '.env', 'MADE_UP=secret\n')
      // What dev gains after the worktree was made is none of its files
      write('of-dev.txt', 'x\n')
      commit()

      await expect(filesOfWorktree(repo.path, HANDLE, readGit)).resolves.toEqual([
        { path: 'a.txt', state: 'changed', plus: 2, minus: 0, isCommitted: true },
        { path: 'edited.txt', state: 'changed', plus: 0, minus: 1, isCommitted: false },
        { path: 'gone.txt', state: 'deleted', plus: 0, minus: 2, isCommitted: true },
        { path: 'new.txt', state: 'added', plus: 3, minus: 0, isCommitted: false },
      ])
    }
  )

  it(
    'should add up the files of commits, and leave out one made and removed again',
    { timeout: 60_000 },
    async () => {
      const { run, write, commit } = initGitRepo(repo.path)
      const workCommit = () => {
        commit(`Work: ${HANDLE}`)
      }
      write('a.txt', 'one\ntwo\n')
      write('made.txt', 'x\n')
      write('passing.txt', 'x\n')
      workCommit()
      write('a.txt', 'two\n')
      write('made.txt', 'x\ny\n')
      fs.rmSync(path.join(repo.path, 'passing.txt'))
      workCommit()
      const item = { kind: 'work', handle: HANDLE, openedAt: '2000-01-01T00:00:00.000Z' }
      // The cast holds because commits are read by when the oldest item was opened alone
      const commits: Commit[] = commitsByHandle(readCommits(repo.path, [item as never], run)).get(HANDLE) ?? []

      await expect(filesOfCommitsWithCounts(commits, repo.path, readGit)).resolves.toEqual([
        { path: 'a.txt', state: 'changed', plus: 1, minus: 1, isCommitted: true },
        { path: 'made.txt', state: 'added', plus: 2, minus: 0, isCommitted: true },
      ])
    }
  )
})
