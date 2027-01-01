import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { initGitRepo } from '../helpers/gitRepo'
import { it } from 'vitest'
import path from 'node:path'
import { rewroteText } from '../../src/commands/gateRewrote'
import { useTempRepo } from '../helpers/tempRepo'
import { writeWorkingTree } from '../../src/git/workingTree'

// The tests make real git repositories, and each git is a process of its own: a busy machine takes seconds for them
describe(rewroteText.name, { timeout: 30_000 }, () => {
  const repo = useTempRepo()

  it('should name under rewrote: the files whose content differs between the two trees', () => {
    const { run, write, commit } = initGitRepo(repo.path)
    write('same.txt', 'same\n')
    write('gone.txt', 'gone\n')
    commit()
    const before = writeWorkingTree(repo.path, run)
    write('a.txt', 'two\n')
    write('new.txt', 'new\n')
    fs.rmSync(path.join(repo.path, 'gone.txt'))
    // Written again with what it held: its content does not differ
    write('same.txt', 'same\n')
    const after = writeWorkingTree(repo.path, run)
    expect(rewroteText({ before, after }, run)).toBe('rewrote:\n  a.txt\n  gone.txt\n  new.txt')
  })

  it('should give nothing when none differs, or a tree is not known', () => {
    const { run } = initGitRepo(repo.path)
    const tree = writeWorkingTree(repo.path, run)
    expect(rewroteText({ before: tree, after: tree }, run)).toBeUndefined()
    expect(rewroteText({ before: '', after: tree }, run)).toBeUndefined()
    expect(rewroteText({ before: tree, after: '' }, run)).toBeUndefined()
  })
})
