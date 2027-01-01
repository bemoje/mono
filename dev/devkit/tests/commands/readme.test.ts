import { CheckFailedError } from '../../src/lib/CheckFailedError'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { createRunContext } from '../helpers/createRunContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { loadRepoGlobs } from '../../src/repo/config/loadRepoGlobs'
import { readmeAction } from '../../src/commands/readme'
import { renderReadmes } from '../../src/lib/readme/renderReadmes'
import { runNpmBin } from '@bemoje/run/runNpmBin'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { existsSync: vi.fn(), readFile: vi.fn(), outputFile: vi.fn() } }
})
vi.mock('@bemoje/run/runNpmBin')
vi.mock('../../src/lib/readme/renderReadmes')
vi.mock('../../src/repo/config/loadRepoGlobs')
vi.mock('../../src/repo/files/resolveWritable', () => {
  return {
    resolveWritable: (_root: string, file: string) => {
      return file
    },
  }
})
vi.mock('../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})

describe(readmeAction.name, () => {
  const run = (check: boolean) => {
    const logger = { log: vi.fn(), warn: vi.fn() }
    return readmeAction(createRunContext<Parameters<typeof readmeAction>[0]>({ opts: { check }, logger }))
  }

  beforeEach(() => {
    vi.mocked(loadRepoGlobs).mockResolvedValue({ problems: [] } as never)
    vi.mocked(renderReadmes).mockResolvedValue(
      new Map([
        ['README.md', 'current'],
        ['apps/tool/README.md', 'new'],
      ])
    )
    vi.mocked(fs.existsSync).mockReturnValue(true)
    vi.mocked(fs.readFile).mockResolvedValue('current' as never)
    // prettier changes nothing
    vi.mocked(runNpmBin).mockImplementation((async (
      _bin: string,
      _args: string[],
      { input }: { input: string }
    ) => {
      return { failed: false, stdout: input }
    }) as never)
  })
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('should with --check fail naming each README that is out of date and what to run, and write none', async () => {
    const result = run(true)

    await expect(result).rejects.toThrow(CheckFailedError)
    await expect(result).rejects.toThrow(/^Out of date: apps\/tool\/README\.md\. Run yarn dk readme/)
    expect(fs.outputFile).not.toHaveBeenCalled()
  })

  it('should with --check pass when every README is current', async () => {
    vi.mocked(renderReadmes).mockResolvedValue(new Map([['README.md', 'current']]))

    await expect(run(true)).resolves.toBeUndefined()
  })

  it('should write only the README that is out of date', async () => {
    await run(false)

    expect(fs.outputFile).toHaveBeenCalledExactlyOnceWith('apps/tool/README.md', 'new')
  })
})
