import { beforeEach } from 'vitest'
import { checkPackedBuild } from '../../../src/lib/build/checkPackedBuild'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { runProgram } from '@bemoje/run/runProgram'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return {
    default: {
      mkdtemp: vi.fn(() => {
        return '/temp/pack'
      }),
      readdir: vi.fn(() => {
        return ['tool-1.0.0.tgz']
      }),
      remove: vi.fn(),
    },
  }
})
vi.mock('glob', () => {
  return {
    globSync: () => {
      return ['package.json', 'tool.cjs', '.npmrc']
    },
  }
})
vi.mock('@bemoje/run/runProgram', () => {
  return { runProgram: vi.fn() }
})
vi.mock('@bemoje/run/runNpmBin', () => {
  return {
    runNpmBin: vi.fn(() => {
      return { failed: false }
    }),
  }
})

const log = { log: vi.fn(), error: vi.fn(), line: vi.fn() }
const npmPacks = (...paths: string[]) => {
  const files = paths.map((path) => {
    return { path }
  })
  vi.mocked(runProgram).mockResolvedValue({ failed: false, stdout: JSON.stringify([{ files }]) } as never)
}

describe(checkPackedBuild.name, () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should fail a build with a file that npm leaves out of the package', async () => {
    npmPacks('package.json', 'tool.cjs')
    await expect(checkPackedBuild('/build', log)).resolves.toBe(
      'npm leaves files of the build out of the package: .npmrc'
    )
    expect(runNpmBin).not.toHaveBeenCalled()
    expect(fs.remove).toHaveBeenCalledWith('/temp/pack')
  })

  it('should give the package to publint when all of the build is in it', async () => {
    npmPacks('package.json', 'tool.cjs', '.npmrc')
    await expect(checkPackedBuild('/build', log)).resolves.toBeUndefined()
    expect(vi.mocked(runNpmBin).mock.calls[0][1]?.[0]).toBe('/temp/pack/tool-1.0.0.tgz')
  })
})
