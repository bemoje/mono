import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { readRepoTexts } from '../../../src/lib/cleanup/readRepoTexts'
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
    await replaceEmDashesInRepoFiles({ files: await readRepoTexts(), onEdited, onSkipped })
    expect(vi.mocked(fs.writeFile).mock.calls).toEqual([[upath.resolve('/repo/a.md'), 'a - b', 'utf8']])
    expect(onEdited.mock.calls).toEqual([['a.md']])
    expect(onSkipped.mock.calls).toEqual([['linked/b.md', '/repo/linked']])
  })

  it('should skip a file gone since it was listed, and throw what is not that', async () => {
    const onEdited = vi.fn()
    vi.mocked(fs.stat).mockRejectedValue(Object.assign(new Error('gone'), { code: 'ENOENT' }) as never)
    await replaceEmDashesInRepoFiles({ files: await readRepoTexts(), onEdited, onSkipped: vi.fn() })
    expect(onEdited).not.toHaveBeenCalled()
    vi.mocked(fs.stat).mockRejectedValue(Object.assign(new Error('not allowed'), { code: 'EPERM' }) as never)
    await expect(readRepoTexts()).rejects.toThrow('not allowed')
  })

  it('should not edit a file that is not UTF-8', async () => {
    const onEdited = vi.fn()
    const files = [{ file: 'a.md', text: `a ${EM_DASH} b`, isUtf8: false }]
    await replaceEmDashesInRepoFiles({ files, onEdited, onSkipped: vi.fn() })
    expect(onEdited).not.toHaveBeenCalled()
  })

  it('should give nothing', () => {
    expectTypeOf(replaceEmDashesInRepoFiles).returns.resolves.toBeVoid()
  })
})
