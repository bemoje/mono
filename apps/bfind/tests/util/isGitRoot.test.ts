import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { isGitRoot } from '../../src/util/isGitRoot'
import { it } from 'vitest'
import { makeTempDir } from '../helpers/makeTempDir'

describe(isGitRoot.name, () => {
  const root = makeTempDir('isGitRoot', {
    'repo/.git/HEAD': '',
    'repo/src/index.ts': '',
    'worktree/.git': 'gitdir: elsewhere',
  })
  afterAll(() => {
    return fs.rmSync(root, { recursive: true, force: true })
  })

  it('should be true for a directory with a .git directory or a .git file, and false below it', () => {
    expect(isGitRoot(`${root}/repo`)).toBe(true)
    expect(isGitRoot(`${root}/worktree`)).toBe(true)
    expect(isGitRoot(`${root}/repo/src`)).toBe(false)
    expect(isGitRoot(root)).toBe(false)
  })
})
