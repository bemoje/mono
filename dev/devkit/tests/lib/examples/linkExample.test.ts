import type { Example } from '../../../src/lib/examples/Example'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { linkExample } from '../../../src/lib/examples/linkExample'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), lstatSync: vi.fn(), readFile: vi.fn(), writeFile: vi.fn() } }
})
vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})

const EXAMPLE: Readonly<Example> = {
  file: 'libs/x/examples/a.example.ts',
  name: 'a',
  text: '',
  source: 'libs/x/src/types/a.ts',
  specifier: '@fix/x/a',
}
const LINKED = [
  "import type * as example from '../../examples/a.example'",
  '',
  '/**',
  ' * @see {@link example}',
  ' */',
  'export type a = 1',
].join('\n')

describe(linkExample.name, () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should write the link into the file the example shows, with the path from there', async () => {
    vi.mocked(fs.readFile).mockResolvedValue('export type a = 1' as never)
    await expect(linkExample(EXAMPLE)).resolves.toBe(true)
    expect(vi.mocked(fs.writeFile).mock.calls).toEqual([[upath.resolve('/repo/libs/x/src/types/a.ts'), LINKED]])
  })

  it('should write nothing where the link is', async () => {
    vi.mocked(fs.readFile).mockResolvedValue(LINKED as never)
    await expect(linkExample(EXAMPLE)).resolves.toBe(false)
    expect(fs.writeFile).not.toHaveBeenCalled()
  })

  it('should not write through a link that leads out of the repo', async () => {
    vi.mocked(fs.readFile).mockResolvedValue('export type a = 1' as never)
    vi.mocked(fs.lstatSync).mockReturnValueOnce({
      isSymbolicLink: () => {
        return true
      },
    } as never)
    await expect(linkExample(EXAMPLE)).rejects.toThrow('/repo/libs is a link')
    expect(fs.writeFile).not.toHaveBeenCalled()
  })

  it('should say whether it wrote', () => {
    expectTypeOf(linkExample).toEqualTypeOf<(example: Example) => Promise<boolean>>()
  })
})
