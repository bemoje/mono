import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { readChangesets } from '../../../src/lib/changeset/readChangesets'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), readdirSync: vi.fn(), readFileSync: vi.fn() } }
})
vi.mock('@bemoje/run/runProgramSync')
vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})

function changesetsOf(files: Record<string, string>, gitLog = '') {
  vi.mocked(fs.existsSync).mockReturnValue(true)
  vi.mocked(fs.readdirSync).mockReturnValue(Object.keys(files) as never)
  vi.mocked(fs.readFileSync).mockImplementation(((path: string) => {
    return files[path.split('/').at(-1)!]
  }) as never)
  vi.mocked(runProgramSync).mockReturnValue({ stdout: gitLog } as never)
  return readChangesets()
}

describe(readChangesets.name, () => {
  it('should read the quoted package names of a changeset header', () => {
    const changesets = changesetsOf({ 'one.md': `---\n"@fix/a": patch\n'b': patch\nc: patch\n---\n\nText.\n` })
    expect([...changesets.keys()]).toEqual(['@fix/a', 'b', 'c'])
  })

  it('should read the bump kind of each package', () => {
    const changesets = changesetsOf({ 'one.md': `---\n"a": patch\n"b": minor\n"c": major\n---\n\nText.\n` })
    expect(
      ['a', 'b', 'c'].map((name) => {
        return changesets.get(name)?.[0].bump
      })
    ).toEqual(['patch', 'minor', 'major'])
  })

  it('should skip the README of the changesets directory', () => {
    const changesets = changesetsOf({ 'README.md': `---\n"a": patch\n---\n`, 'one.md': `---\n"b": patch\n---\n` })
    expect([...changesets.keys()]).toEqual(['b'])
  })

  it('should give the commit that added each changeset file', () => {
    const gitLog = 'commit c2\n.changeset/two.md\n\ncommit c1\n.changeset/one.md\n'
    const changesets = changesetsOf(
      {
        'one.md': `---\n"a": patch\n---\n`,
        'two.md': `---\n"a": minor\n---\n`,
        'new.md': `---\n"a": patch\n---\n`,
      },
      gitLog
    )
    expect(changesets.get('a')).toEqual([
      { file: 'new.md', bump: 'patch', added: '' },
      { file: 'one.md', bump: 'patch', added: 'c1' },
      { file: 'two.md', bump: 'minor', added: 'c2' },
    ])
  })
})
