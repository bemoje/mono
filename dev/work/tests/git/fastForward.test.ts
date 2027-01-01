import type { RunGit } from '../../src/git/runGit'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { fastForward } from '../../src/git/fastForward'
import fs from 'node:fs'
import { it } from 'vitest'
import path from 'node:path'
import { runGit } from '../../src/git/runGit'
import { onTestFinished } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'
import { useTempRepo } from '../helpers/tempRepo'
import { writeFileIn } from '../helpers/tempRepo'

const repo = useTempRepo()

const git = (...args: string[]) => {
  return runGit(['-c', 'user.name=n', '-c', 'user.email=e', ...args], repo.path)
}
const commitAll = () => {
  git('add', '--all', '--force')
  git('commit', '--quiet', '-m', 'c')
  return git('rev-parse', 'HEAD').trim()
}
const textOf = (file: string) => {
  return fs.readFileSync(path.join(repo.path, file), 'utf8')
}
const removeFile = (file: string) => {
  fs.rmSync(path.join(repo.path, file))
}

// On dev, with an edit staged, one not staged and a new file, all of which
// the commit leaves alone
describe(fastForward.name, { timeout: 30_000 }, () => {
  let commit = ''
  let statusBefore = ''

  beforeEach(() => {
    git('init', '--quiet', '-b', 'dev')
    git('config', 'core.autocrlf', 'false')
    writeFileIn(repo.path, '.gitignore', '*.ignored')
    for (const file of ['changed', 'gone/deleted', 'staged', 'edited']) {
      writeFileIn(repo.path, file, 'before')
    }
    commitAll()
    git('switch', '--quiet', '-c', 'ahead')
    writeFileIn(repo.path, 'changed', 'after')
    writeFileIn(repo.path, 'new/deep/added', 'after')
    writeFileIn(repo.path, 'new/added.ignored', 'after')
    removeFile('gone/deleted')
    commit = commitAll()
    git('switch', '--quiet', 'dev')
    writeFileIn(repo.path, 'staged', 'mine')
    git('add', 'staged')
    writeFileIn(repo.path, 'edited', 'mine')
    writeFileIn(repo.path, 'untracked', 'mine')
    statusBefore = git('status', '--porcelain')
  })

  const expectAsBefore = () => {
    expect(git('status', '--porcelain')).toBe(statusBefore)
    expect([textOf('changed'), textOf('gone/deleted'), textOf('edited')]).toEqual(['before', 'before', 'mine'])
    expect(fs.existsSync(path.join(repo.path, 'new'))).toBe(false)
  }

  it('should move the branch and leave every edit as it is', () => {
    fastForward(repo.path, commit, runGit)
    expect(git('rev-parse', 'HEAD').trim()).toBe(commit)
    expect(git('status', '--porcelain')).toBe(statusBefore)
  })

  it('should put back all it wrote when the branch cannot be moved', () => {
    writeFileIn(repo.path, '.git/refs/heads/dev.lock', '')
    expect(() => {
      fastForward(repo.path, commit, runGit)
    }).toThrow('cannot lock ref')
    expectAsBefore()
  })

  it('should put back a file that is gone, and leave and name one of other content', () => {
    // As a git that fails between deleting and writing a file, while someone
    // else writes another
    const failsHalfWay: RunGit = (args, cwd, env) => {
      if (args[0] !== 'merge') {
        return runGit(args, cwd, env)
      }
      removeFile('gone/deleted')
      writeFileIn(repo.path, 'changed', 'of someone else')
      throw new Error('boom')
    }
    expect(() => {
      fastForward(repo.path, commit, failsHalfWay)
    }).toThrow('boom\nChanged meanwhile, and left as they are: changed')
    expect([textOf('changed'), textOf('gone/deleted')]).toEqual(['of someone else', 'before'])
  })

  it('should say why git failed also when a directory it made is a link by now', () => {
    const outside = fs.mkdtempSync(path.join(path.dirname(repo.path), 'outside-'))
    onTestFinished(() => {
      return removeWhenFree(outside)
    })
    const linksThenFails: RunGit = (args, cwd, env) => {
      if (args[0] !== 'merge') {
        return runGit(args, cwd, env)
      }
      fs.symlinkSync(outside, path.join(repo.path, 'new'), 'junction')
      throw new Error('boom')
    }
    expect(() => {
      fastForward(repo.path, commit, linksThenFails)
    }).toThrow('boom')
  })

  it('should refuse to write over a file git ignores', () => {
    writeFileIn(repo.path, 'new/added.ignored', 'mine')
    expect(() => {
      fastForward(repo.path, commit, runGit)
    }).toThrow('new/added.ignored')
    expect(textOf('new/added.ignored')).toBe('mine')
    removeFile('new/added.ignored')
    fs.rmdirSync(path.join(repo.path, 'new'))
    expectAsBefore()
  })

  it('should put nothing back while another git is at work, whose files they are', () => {
    writeFileIn(repo.path, '.git/index.lock', '')
    const otherWrites: RunGit = (args, cwd, env) => {
      try {
        return runGit(args, cwd, env)
      } finally {
        if (args[0] === 'merge') {
          writeFileIn(repo.path, 'changed', 'after')
        }
      }
    }
    expect(() => {
      fastForward(repo.path, commit, otherWrites)
    }).toThrow('index.lock')
    expect(textOf('changed')).toBe('after')
  })
})
