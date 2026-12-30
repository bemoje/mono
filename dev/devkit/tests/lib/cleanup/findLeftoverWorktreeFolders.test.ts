import { describe } from 'vitest'
import { expect } from 'vitest'
import { findLeftoverWorktreeFolders } from '../../../src/lib/cleanup/findLeftoverWorktreeFolders'
import { it } from 'vitest'

const dir = 'C:/repo/.claude/worktrees'
const porcelain = [
  'worktree C:/repo\nHEAD abc\nbranch refs/heads/dev',
  `worktree ${dir}/live\nHEAD abc\nbranch refs/heads/live`,
  `worktree ${dir}/gone\nHEAD abc\ndetached\nprunable gitdir file points to non-existent location`,
].join('\n\n')

describe(findLeftoverWorktreeFolders.name, () => {
  it('should give a folder with fewer than two entries that git does not know', () => {
    expect(findLeftoverWorktreeFolders([{ path: `${dir}/old`, entryCount: 1 }], porcelain)).toEqual([`${dir}/old`])
    expect(findLeftoverWorktreeFolders([{ path: `${dir}/old`, entryCount: 0 }], porcelain)).toEqual([`${dir}/old`])
  })

  it('should keep a folder with two or more entries', () => {
    expect(findLeftoverWorktreeFolders([{ path: `${dir}/old`, entryCount: 2 }], porcelain)).toEqual([])
  })

  it('should keep a folder that git lists as a worktree, also in another case', () => {
    const folders = [
      { path: `${dir}/live`, entryCount: 0 },
      { path: `${dir.toUpperCase()}/LIVE`, entryCount: 1 },
    ]
    expect(findLeftoverWorktreeFolders(folders, porcelain)).toEqual([])
  })

  it('should give a folder that git lists as prunable', () => {
    expect(findLeftoverWorktreeFolders([{ path: `${dir}/gone`, entryCount: 1 }], porcelain)).toEqual([
      `${dir}/gone`,
    ])
  })

  it('should read the output of git with CRLF line ends', () => {
    expect(
      findLeftoverWorktreeFolders([{ path: `${dir}/live`, entryCount: 1 }], porcelain.replaceAll('\n', '\r\n'))
    ).toEqual([])
  })
})
