import { CheckFailedError } from '../lib/CheckFailedError'
import type { Logger } from '@bemoje/node/Logger'
import { afterEach } from 'vitest'
import { buildReadme } from './build_readme'
import { buildReadmeAction } from './build_readme'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import { outputFileIfChanged } from '../lib/outputFileIfChanged'
import { renderReadme } from '../lib/renderReadme'
import { runRepoProgram } from '@bemoje/monorepo/runRepoProgram'
import { vi } from 'vitest'

vi.mock('@bemoje/monorepo/runRepoProgram', () => {
  return { runRepoProgram: vi.fn() }
})
vi.mock('../lib/outputFileIfChanged', () => {
  return { outputFileIfChanged: vi.fn() }
})
vi.mock('../lib/renderReadme', () => {
  return { renderReadme: vi.fn() }
})
// The READMEs of a repo whose workspaces are not only in libs and apps
vi.mock('../lib/getReadmeFiles', () => {
  return {
    getReadmeFiles: vi.fn(() => ['README.md', 'libs/a/README.md', 'tools/README.md']),
  }
})

const prettierExits = (exitCode: number) =>
  vi.mocked(runRepoProgram).mockResolvedValue({
    failed: exitCode !== 0,
    exitCode,
    stdout: '',
    stderr: '',
    isCanceled: false,
    timedOut: false,
    signal: undefined,
  } as never)

describe(buildReadme.name, () => {
  const logger = { error: vi.fn() } as unknown as Logger
  afterEach(() => {
    process.exitCode = undefined
    vi.clearAllMocks()
  })

  it('should write the README, format every README with prettier, and resolve when prettier is done', async () => {
    vi.mocked(renderReadme).mockResolvedValue('# mono')
    prettierExits(0)
    await expect(buildReadme(logger)).resolves.toBeUndefined()
    expect(outputFileIfChanged).toHaveBeenCalledWith('README.md', '# mono', logger)
    expect(runRepoProgram).toHaveBeenCalledWith(
      'prettier',
      ['--write', '--ignore-unknown', '--list-different', 'README.md', 'libs/a/README.md', 'tools/README.md'],
      { cwd: getRepoRootDirpath(), reject: false, onLine: expect.any(Function) }
    )
    expect(logger.error).not.toHaveBeenCalled()
    expect(process.exitCode).toBeUndefined()
  })

  it("should print prettier's lines through the logger: what it writes to stderr as errors", async () => {
    const lines = { log: vi.fn(), error: vi.fn() }
    vi.mocked(renderReadme).mockResolvedValue('# mono')
    prettierExits(0)
    await buildReadme(lines as unknown as Logger)
    const { onLine } = vi.mocked(runRepoProgram).mock.calls[0][2]!
    onLine!('README.md', 'stdout')
    onLine!('[error] oops', 'stderr')
    expect(lines.log).toHaveBeenCalledWith('README.md')
    expect(lines.error).toHaveBeenCalledWith('[error] oops')
  })

  it('should throw when prettier fails, carry its exit code, and leave the exit code of the process alone', async () => {
    vi.mocked(renderReadme).mockResolvedValue('# mono')
    prettierExits(2)
    const result = buildReadme(logger)
    await expect(result).rejects.toThrow(CheckFailedError)
    await expect(result).rejects.toMatchObject({
      message: 'prettier could not format the READMEs (exit code 2).',
      exitCode: 2,
    })
    expect(logger.error).toHaveBeenCalledWith('prettier could not format the READMEs')
    expect(process.exitCode).toBeUndefined()
  })
})

describe(buildReadmeAction.name, () => {
  const logger = { error: vi.fn() } as unknown as Logger
  afterEach(() => {
    process.exitCode = undefined
    vi.clearAllMocks()
  })

  it('should print the same line and set the exit code that prettier gave, throwing nothing', async () => {
    vi.mocked(renderReadme).mockResolvedValue('# mono')
    prettierExits(2)
    await expect(buildReadmeAction({}, { logger })).resolves.toBeUndefined()
    expect(vi.mocked(logger.error).mock.calls).toEqual([['prettier could not format the READMEs']])
    expect(process.exitCode).toBe(2)
  })

  it('should leave the exit code alone when prettier is done', async () => {
    vi.mocked(renderReadme).mockResolvedValue('# mono')
    prettierExits(0)
    await buildReadmeAction({}, { logger })
    expect(process.exitCode).toBeUndefined()
  })

  it('should throw on an error that is not a failed check', async () => {
    vi.mocked(renderReadme).mockRejectedValue(new Error('no coverage summary'))
    await expect(buildReadmeAction({}, { logger })).rejects.toThrow('no coverage summary')
    expect(process.exitCode).toBeUndefined()
  })
})
