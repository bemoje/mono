import type { Example } from '../../../src/lib/examples/Example'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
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
  return {
    default: {
      lstatSync: vi.fn(),
      outputFileSync: vi.fn(),
      readdirSync: vi.fn(),
      removeSync: vi.fn(),
      rmdirSync: vi.fn(),
    },
  }
})
vi.mock('@bemoje/run/runFile')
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
  text: "import { a } from '../src/a'\nconst b = a()",
  source: 'libs/x/src/a.ts',
  specifier: '@fix/x/a',
}
const PROGRAMS = '.dist/example-runs'
const PROGRAM = upath.resolve('/repo', PROGRAMS, 'x/a.ts')

describe(runExample.name, () => {
  beforeEach(() => {
    vi.mocked(fs.readdirSync).mockReturnValue([])
  })

  afterEach(() => {
    vi.resetAllMocks()
  })

  it('should run the example from the root as a user imports it, give what it printed, and remove the program', async () => {
    vi.mocked(runFile).mockResolvedValue({ failed: false, all: 'one' } as never)
    await expect(runExample(EXAMPLE, PROGRAMS)).resolves.toBe('one')
    expect(vi.mocked(fs.outputFileSync).mock.calls).toEqual([
      [PROGRAM, "import { a } from '@fix/x/a'\nconst b = a()"],
    ])
    expect(vi.mocked(runFile).mock.calls[0]).toMatchObject([PROGRAM, [], { cwd: '/repo' }])
    expect(vi.mocked(fs.removeSync).mock.calls).toEqual([[PROGRAM]])
    expect(vi.mocked(fs.rmdirSync).mock.calls).toEqual([
      [upath.dirname(PROGRAM)],
      [upath.resolve('/repo', PROGRAMS)],
    ])
  })

  it('should leave a directory that is not empty', async () => {
    vi.mocked(runFile).mockResolvedValue({ failed: false, all: 'one' } as never)
    vi.mocked(fs.readdirSync).mockReturnValue(['b.ts'] as never)
    await runExample(EXAMPLE, PROGRAMS)
    expect(fs.rmdirSync).not.toHaveBeenCalled()
  })

  it('should throw with what a failed example printed, and leave its program to be looked at', async () => {
    vi.mocked(runFile).mockResolvedValue({ failed: true, exitCode: 1, all: 'Error: one' } as never)
    await expect(runExample(EXAMPLE, PROGRAMS)).rejects.toThrow(
      /^\.dist\/example-runs\/x\/a\.ts [^\n]*\nError: one$/
    )
    expect(fs.removeSync).not.toHaveBeenCalled()
  })

  it('should not run an example that the build cannot write into a TSDoc', async () => {
    const text = `${EXAMPLE.text}\n@a() class C {}`
    await expect(runExample({ ...EXAMPLE, text }, PROGRAMS)).rejects.toThrow('"@a()"')
    expect(runFile).not.toHaveBeenCalled()
  })

  it('should give text', () => {
    expectTypeOf(runExample).toEqualTypeOf<(example: Example, programsDirpath: string) => Promise<string>>()
  })
})
