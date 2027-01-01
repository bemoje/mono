import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findBashOfGitForWindows } from '../../src/internal/findBashOfGitForWindows'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'find-git-bash-')))
const write = (file: string) => {
  fs.mkdirSync(path.dirname(path.join(base, file)), { recursive: true })
  fs.writeFileSync(path.join(base, file), '', { mode: 0o755 })
  return path.join(base, file)
}
// A Git for Windows with git in cmd, bash in bin and sh in usr\bin only, and a git with no shell
write('Git/cmd/git.exe')
const bash = write('Git/bin/bash.exe')
const sh = write('Git/usr/bin/sh.exe')
const lonelyGit = write('lonely/a/b/c/git.exe')
const onPath = (directory: string) => {
  return { env: { PATH: path.join(base, directory), PATHEXT: '.exe' }, extendEnv: false }
}

describe.runIf(process.platform === 'win32')(findBashOfGitForWindows.name, () => {
  afterAll(() => {
    return removeWhenFree(base)
  })

  it('should find the bash or sh of the Git for Windows whose git is on the PATH', () => {
    expect(findBashOfGitForWindows('bash', onPath('Git/cmd'))).toBe(bash)
    expect(findBashOfGitForWindows('sh', onPath('Git/cmd'))).toBe(sh)
    // Of this machine: never WSL's launcher in System32 or WindowsApps
    expect(findBashOfGitForWindows('bash', {})).toMatch(/\\Git\\(usr\\)?bin\\bash\.exe$/i)
  })

  it('should throw when no git is on the PATH, or it has no such shell', () => {
    expect(() => {
      return findBashOfGitForWindows('bash', onPath('none'))
    }).toThrow('bash code runs on Windows by the bash of Git for Windows, and no git is on the PATH.')
    expect(() => {
      return findBashOfGitForWindows('sh', onPath('lonely/a/b/c'))
    }).toThrow(`sh code runs on Windows by the sh of Git for Windows, and the git at ${lonelyGit} has none.`)
  })
})
