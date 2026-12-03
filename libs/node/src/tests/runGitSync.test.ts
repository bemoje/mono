import { ProgramError } from '../ProgramError'
import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { runGitSync } from '../runGitSync'

describe(runGitSync.name, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'runGitSync-'))
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }))
  const git = (...args: string[]) =>
    runGitSync(['-c', 'user.name=test', '-c', 'user.email=test@example.com', ...args], { cwd: dir })

  it('should give what git writes, trimmed', () => {
    git('init', '-q')
    fs.writeFileSync(path.join(dir, 'a file.txt'), 'one\n')
    git('add', '.')
    git('commit', '-q', '-m', 'the "first" commit')
    expect(git('log', '-1', '--format=%s')).toBe('the "first" commit')
    expect(git('ls-files')).toBe('a file.txt')
  })

  it('should give it input to read', () => {
    expect(runGitSync(['hash-object', '--stdin'], { cwd: dir, input: 'one\n' })).toBe(
      '5626abf0f72e58d7a153368ba57db4c673c0e171'
    )
  })

  it('should throw a ProgramError that holds what git wrote to stderr, when git fails', () => {
    let error: unknown
    try {
      git('show', 'no-such-revision')
    } catch (caught) {
      error = caught
    }
    expect(error).toBeInstanceOf(ProgramError)
    expect((error as ProgramError).result.stderr).toContain('no-such-revision')
    expect((error as ProgramError).message).toMatch(
      /git .*show no-such-revision failed with exit code 128:\n.*no-such-revision/s
    )
  })

  it('should give nothing when the output goes to the terminal', () => {
    expect(runGitSync(['--version'], { stdio: 'ignore' })).toBe('')
  })
})
