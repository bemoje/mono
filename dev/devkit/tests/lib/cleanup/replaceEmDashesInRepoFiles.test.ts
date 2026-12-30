import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { replaceEmDashesInRepoFiles } from '../../../src/lib/cleanup/replaceEmDashesInRepoFiles'
import upath from 'upath'
import { vi } from 'vitest'

const EM_DASH = String.fromCharCode(8212)

vi.mock('fs-extra', () => {
  return { default: { lstatSync: vi.fn(), readFile: vi.fn(), stat: vi.fn(), writeFile: vi.fn() } }
})
vi.mock('../../../src/repo/files/listRepoFiles', () => {
  return {
    listRepoFiles: () => {
      return ['a.md', 'linked/b.md', 'linked/plain.md']
    },
  }
})
vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})

describe(replaceEmDashesInRepoFiles.name, () => {
  it('should edit the files of the repo, and only name one behind a link', async () => {
    vi.mocked(fs.stat).mockResolvedValue({
      isFile: () => {
        return true
      },
    } as never)
    vi.mocked(fs.readFile).mockImplementation((async (file: string) => {
      return Buffer.from(file.endsWith('plain.md') ? 'a - b' : `a ${EM_DASH} b`)
    }) as never)
    vi.mocked(fs.lstatSync).mockImplementation(((path: string) => {
      return {
        isSymbolicLink: () => {
          return path === '/repo/linked'
        },
      }
    }) as never)
    const onEdited = vi.fn()
    const onSkipped = vi.fn()
    await replaceEmDashesInRepoFiles({ onEdited, onSkipped })
    expect(vi.mocked(fs.writeFile).mock.calls).toEqual([[upath.resolve('/repo/a.md'), 'a - b', 'utf8']])
    expect(onEdited.mock.calls).toEqual([['a.md']])
    expect(onSkipped.mock.calls).toEqual([['linked/b.md', '/repo/linked']])
  })

  it('should give nothing', () => {
    expectTypeOf(replaceEmDashesInRepoFiles).returns.resolves.toBeVoid()
  })
})
