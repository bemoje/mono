import type { Example } from '../../../src/lib/examples/Example'
import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { readExample } from '../../../src/lib/examples/readExample'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { readFile: vi.fn(), pathExists: vi.fn() } }
})
vi.mock('../../../src/repo/workspaces/findWorkspaceContaining', () => {
  return {
    findWorkspaceContaining: () => {
      return createTestWorkspace('@fix/x', 'libs/x')
    },
  }
})

const FILE = 'libs/x/examples/a.example.ts'

function read(text: string, sources = ['src/a.ts', 'src/types/a.ts', 'src/b.ts', 'src/lib/a.ts']) {
  vi.mocked(fs.readFile).mockResolvedValue(text as never)
  vi.mocked(fs.pathExists).mockImplementation(((filepath: string) => {
    return Promise.resolve(
      sources.some((source) => {
        return filepath.endsWith(`/repo/libs/x/${source}`)
      })
    )
  }) as never)
  return readExample(FILE)
}

describe(readExample.name, () => {
  it('should say what the example shows, in src and in its types directory, and how a user imports it', async () => {
    const text = "import { a } from '../src/a'\na()"
    const example = { file: FILE, name: 'a', text, source: 'libs/x/src/a.ts', specifier: '@fix/x/a' }
    await expect(read(text)).resolves.toEqual(example)
    const ofType = "import type { a } from '../src/types/a'"
    await expect(read(ofType)).resolves.toEqual({ ...example, text: ofType, source: 'libs/x/src/types/a.ts' })
  })

  it('should throw for an example that imports no file of its name, and for one whose file is gone', async () => {
    const problem = 'It imports no "a" from a file of that name in libs/x/src or libs/x/src/types.'
    await expect(read("import { a } from '@fix/x/a'")).rejects.toThrow(problem)
    await expect(read("import { a } from '../src/b'")).rejects.toThrow(problem)
    await expect(read("import { a } from '../src/lib/a'")).rejects.toThrow(problem)
    await expect(read("import { a } from '../src/a'", [])).rejects.toThrow(problem)
  })

  it('should give an example', () => {
    expectTypeOf(readExample).toEqualTypeOf<(file: string) => Promise<Example>>()
  })
})
