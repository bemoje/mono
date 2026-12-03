import { ProgramError } from '../ProgramError'
import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { runGit } from '../runGit'

describe(runGit.name, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'runGit-'))
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }))

  it('should give what git writes, trimmed', async () => {
    await runGit(['init', '-q'], { cwd: dir })
    expect(await runGit(['rev-parse', '--is-inside-work-tree'], { cwd: dir })).toBe('true')
  })

  it('should reject with a ProgramError that holds what git wrote to stderr, when git fails', async () => {
    const running = runGit(['merge-base', '--is-ancestor', 'no-such', 'revision'], { cwd: dir })
    await expect(running).rejects.toThrow(ProgramError)
    await expect(running).rejects.toMatchObject({ result: { stderr: expect.stringContaining('no-such') } })
  })
})
