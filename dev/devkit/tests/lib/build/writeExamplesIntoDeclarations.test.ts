import type { Workspace } from '../../../src/repo/workspaces/Workspace'
import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { vi } from 'vitest'
import { writeExamplesIntoDeclarations } from '../../../src/lib/build/writeExamplesIntoDeclarations'

vi.mock('fs-extra', () => {
  return {
    default: {
      existsSync: vi.fn(),
      readFileSync: vi.fn(),
      readFile: vi.fn(),
      writeFile: vi.fn(),
      realpathSync: vi.fn(),
    },
  }
})
vi.mock('glob', () => {
  return {
    globSync: () => {
      return ['index.d.ts']
    },
  }
})
vi.mock('../../../src/repo/files/resolveWritable', () => {
  return {
    resolveWritable: (_dirpath: string, path: string) => {
      return path
    },
  }
})

const DECLARATION = '/** @see {@link example} */\ndeclare const a: 1;'

/** Writes into one declaration, with the example file of `a` when its text is given. */
function write(example?: string, linkedTo?: string) {
  vi.mocked(fs.realpathSync).mockImplementation(((path: string) => {
    return path.endsWith('.ts') && linkedTo ? linkedTo : path
  }) as never)
  vi.mocked(fs.readFile).mockResolvedValue(DECLARATION as never)
  vi.mocked(fs.existsSync).mockImplementation((file) => {
    return example !== undefined && String(file).endsWith('/libs/x/examples/a.example.ts')
  })
  vi.mocked(fs.readFileSync).mockReturnValue(example ?? '')
  return writeExamplesIntoDeclarations(createTestWorkspace('@fix/x', 'libs/x'))
}

describe(writeExamplesIntoDeclarations.name, () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should write the code of the example file, without the import of what it shows', async () => {
    await expect(write("import { a } from '../src/a'\n\na()\n")).resolves.toEqual([])
    expect(vi.mocked(fs.writeFile).mock.calls).toEqual([
      ['index.d.ts', '/** @example\n * a() */\ndeclare const a: 1;'],
    ])
  })

  it('should give the problem of a link with no example file', async () => {
    await expect(write()).resolves.toEqual([expect.stringContaining('"a" links to an example')])
  })

  it('should name the example file that cannot be written into a TSDoc', async () => {
    await expect(write('@a() class B {}')).rejects.toThrow('libs/x/examples/a.example.ts: "@a()"')
  })

  it('should not read an example file that is a link out of the directory of the lib', async () => {
    await expect(write('a()', '/repo/libs/secret.ts')).rejects.toThrow('leads to /repo/libs/secret.ts')
    expect(fs.readFileSync).not.toHaveBeenCalled()
    expect(fs.writeFile).not.toHaveBeenCalled()
  })

  it('should give the problems', () => {
    expectTypeOf(writeExamplesIntoDeclarations).toEqualTypeOf<(workspace: Workspace) => Promise<string[]>>()
  })
})
