import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { initGitRepo } from '../helpers/gitRepo'
import { it } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { useTempRepo } from '../helpers/tempRepo'
import { vi } from 'vitest'
import { writeWorkingTree } from '../../src/git/workingTree'

// The tests make real git repositories, and each git is a process of its own: a busy machine takes seconds for them
vi.setConfig({ testTimeout: 30_000 })

const HELD = 'EPERM: operation not permitted'

describe(writeWorkingTree.name, () => {
  const repo = useTempRepo()

  it('should give the tree when its temp index is held for a moment, and then remove it', () => {
    const { run, git } = initGitRepo(repo.path)
    const remove = vi.spyOn(fs, 'rmSync').mockImplementationOnce(() => {
      throw new Error(HELD)
    })
    try {
      expect(writeWorkingTree(repo.path, run)).toBe(git('rev-parse', 'HEAD^{tree}'))
      expect(fs.existsSync(remove.mock.calls[0]![0])).toBe(false)
    } finally {
      remove.mockRestore()
    }
  })

  it('should give the tree, or the error of git, when its temp index cannot be removed', async () => {
    const { run, git } = initGitRepo(repo.path)
    const held: string[] = []
    let now = 0
    // Each look at the clock is a minute later: the wait is over at once
    vi.spyOn(performance, 'now').mockImplementation(() => {
      return (now += 60_000)
    })
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.spyOn(fs, 'rmSync').mockImplementation((directory) => {
      held.push(String(directory))
      throw new Error(HELD)
    })
    try {
      expect(writeWorkingTree(repo.path, run)).toBe(git('rev-parse', 'HEAD^{tree}'))
      expect(warn).toHaveBeenCalledWith(expect.stringContaining(HELD))
      expect(() => {
        return writeWorkingTree(repo.path, (args, cwd, env) => {
          if (args[0] === 'write-tree') {
            throw new Error('fatal: error building trees')
          }
          return run(args, cwd, env)
        })
      }).toThrow('error building trees')
    } finally {
      vi.restoreAllMocks()
      await Promise.all(
        held.map((directory) => {
          return removeWhenFree(directory)
        })
      )
    }
  })
})
