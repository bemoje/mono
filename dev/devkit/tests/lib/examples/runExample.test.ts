import type { Example } from '../../../src/lib/examples/Example'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { runExample } from '../../../src/lib/examples/runExample'
import { runFile } from '@bemoje/run/runFile'
import upath from 'upath'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { lstatSync: vi.fn(), outputFile: vi.fn(), remove: vi.fn() } }
})
vi.mock('@bemoje/run/runFile')
vi.mock('../../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})

const EXAMPLE: Example = {
  file: 'libs/x/examples/a.example.ts',
  name: 'a',
  text: "import { a } from '../src/a'\nconst b = a()",
  source: 'libs/x/src/a.ts',
  specifier: '@fix/x/a',
}
const PROGRAM = upath.resolve('/repo/.temp/x/a.ts')

describe(runExample.name, () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('should run the example from the root as a user imports it, give what it printed, and remove the program', async () => {
    vi.mocked(runFile).mockResolvedValue({ failed: false, all: 'one' } as never)
    await expect(runExample(EXAMPLE, '.temp')).resolves.toBe('one')
    expect(vi.mocked(fs.outputFile).mock.calls).toEqual([[PROGRAM, "import { a } from '@fix/x/a'\nconst b = a()"]])
    expect(vi.mocked(runFile).mock.calls[0]).toMatchObject([PROGRAM, [], { cwd: '/repo' }])
    expect(vi.mocked(fs.remove).mock.calls).toEqual([[PROGRAM]])
  })

  it('should throw with what a failed example printed, and leave its program to be looked at', async () => {
    vi.mocked(runFile).mockResolvedValue({ failed: true, exitCode: 1, all: 'Error: one' } as never)
    await expect(runExample(EXAMPLE, '.temp')).rejects.toThrow(/^\.temp\/x\/a\.ts [^\n]*\nError: one$/)
    expect(fs.remove).not.toHaveBeenCalled()
  })

  it('should not run an example that the build cannot write into a TSDoc', async () => {
    const text = `${EXAMPLE.text}\n@a() class C {}`
    await expect(runExample({ ...EXAMPLE, text }, '.temp')).rejects.toThrow('"@a()"')
    expect(runFile).not.toHaveBeenCalled()
  })

  it('should give text', () => {
    expectTypeOf(runExample).toEqualTypeOf<(example: Example, programsDirpath: string) => Promise<string>>()
  })
})
