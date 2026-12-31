import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { diskCaseOf } from '../../../src/repo/files/diskCaseOf'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { isCaseInsensitive } from '../../../src/repo/files/isCaseInsensitive'
import { it } from 'vitest'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('../../../src/repo/files/isCaseInsensitive', () => {
  return { isCaseInsensitive: vi.fn() }
})
vi.mock('fs-extra', () => {
  return { default: { readdirSync: vi.fn() } }
})

const base = upath.resolve('/Base')
const root = `${base}/root`

/** The files on disk: a directory lists the names below it, in their case; one that is not there throws. */
const DISK = [`${root}/Src/Foo.ts`, `${base}/Outside/Bar.ts`] as const

function listDisk(directory: string): string[] {
  const prefix = directory.endsWith('/') ? directory : `${directory}/`
  const names = DISK.filter((file) => {
    return file.startsWith(prefix)
  }).map((file) => {
    return file.slice(prefix.length).split('/')[0]
  })
  if (!names.length) {
    throw Object.assign(new Error(`ENOENT: ${directory}`), { code: 'ENOENT' })
  }
  return [...new Set(names)]
}

describe(diskCaseOf.name, () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('should give a path in the case it has on disk, from the root or absolute', () => {
    vi.mocked(isCaseInsensitive).mockReturnValue(true)
    vi.mocked(fs.readdirSync).mockImplementation(listDisk as unknown as typeof fs.readdirSync)
    const diskCase = diskCaseOf(root)
    expect(diskCase('src/foo.TS')).toBe('Src/Foo.ts')
    expect(diskCase(`${root}/SRC/FOO.ts`)).toBe('Src/Foo.ts')
    expect(diskCase(`${base}/outside/bar.ts`)).toBe(`${base}/Outside/Bar.ts`)
    expect(diskCase('src/gone/Here.ts')).toBe('Src/gone/Here.ts')
  })

  it('should give a path as it is, from the root, where case counts', () => {
    vi.mocked(isCaseInsensitive).mockReturnValue(false)
    expect(diskCaseOf(root)(`${root}/src/foo.TS`)).toBe('src/foo.TS')
    expect(fs.readdirSync).not.toHaveBeenCalled()
  })
})
