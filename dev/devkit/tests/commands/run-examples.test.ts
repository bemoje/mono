import { CheckFailedError } from '../../src/lib/CheckFailedError'
import type { Example } from '../../src/lib/examples/Example'
import { beforeEach } from 'vitest'
import { createRunContext } from '../helpers/createRunContext'
import { describe } from 'vitest'
import { exampleFilesOfRepo } from '../../src/lib/examples/exampleFilesOfRepo'
import { expandGlobs } from '../../src/repo/files/expandGlobs'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getExamplesDependentOnChangesSinceBaseCommit } from '../../src/lib/examples/getExamplesDependentOnChangesSinceBaseCommit'
import { it } from 'vitest'
import { linkExample } from '../../src/lib/examples/linkExample'
import { readExample } from '../../src/lib/examples/readExample'
import { runExample } from '../../src/lib/examples/runExample'
import { runExamplesAction } from '../../src/commands/run-examples'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return { default: { lstatSync: vi.fn(), remove: vi.fn() } }
})
vi.mock('../../src/repo/workspaces/getRepoRootDirpath', () => {
  return {
    getRepoRootDirpath: () => {
      return '/repo'
    },
  }
})
vi.mock('../../src/repo/files/expandGlobs')
vi.mock('../../src/lib/examples/exampleFilesOfRepo')
vi.mock('../../src/lib/examples/getExamplesDependentOnChangesSinceBaseCommit')
vi.mock('../../src/lib/examples/linkExample')
vi.mock('../../src/lib/examples/readExample')
vi.mock('../../src/lib/examples/runExample')

const ran = () => {
  return vi.mocked(runExample).mock.calls.map(([{ file }]) => {
    return file
  })
}

function run({ globs = [] as string[], opts = {} } = {}) {
  const logger = { log: vi.fn(), error: vi.fn() }
  const ctx = createRunContext<Parameters<typeof runExamplesAction>[0]>({ args: [globs], opts, logger })
  return { result: runExamplesAction(ctx), logger }
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(exampleFilesOfRepo).mockResolvedValue(['a.example.ts', 'b.example.ts'])
  vi.mocked(readExample).mockImplementation((file) => {
    return Promise.resolve({ file, source: `src/${file}` } as Example)
  })
  vi.mocked(linkExample).mockResolvedValue(false)
  vi.mocked(runExample).mockResolvedValue('')
})

describe(runExamplesAction.name, () => {
  it('should link each example before it runs it', async () => {
    const steps: string[] = []
    vi.mocked(linkExample).mockImplementation(({ file }) => {
      steps.push(`link ${file}`)
      return Promise.resolve(file === 'a.example.ts')
    })
    vi.mocked(runExample).mockImplementation(({ file }) => {
      steps.push(`run ${file}`)
      return Promise.resolve('')
    })
    const { result, logger } = run()
    await result
    for (const file of ['a.example.ts', 'b.example.ts']) {
      expect(
        steps.filter((step) => {
          return step.endsWith(file)
        })
      ).toEqual([`link ${file}`, `run ${file}`])
    }
    expect(logger.log.mock.calls.flat()).toContain('src/a.example.ts: linked to its example')
    expect(logger.log.mock.calls.flat()).not.toContain('src/b.example.ts: linked to its example')
  })

  it('should run the others when one fails, name it with what it printed, and fail', async () => {
    vi.mocked(runExample).mockRejectedValueOnce(new Error('it printed this'))
    const { result, logger } = run()
    await expect(result).rejects.toThrow(new CheckFailedError('1 of 2 example(s) failed'))
    expect(ran()).toEqual(['a.example.ts', 'b.example.ts'])
    expect(logger.error.mock.calls).toEqual([[expect.stringMatching(/a\.example\.ts\nit printed this$/)]])
    expect(logger.log.mock.calls.flat()).toEqual(['✅ 1 of 2 example(s) succeeded'])
  })

  it('should fail for an example that cannot be read or linked', async () => {
    vi.mocked(readExample).mockRejectedValueOnce(new Error('it imports nothing'))
    vi.mocked(linkExample).mockRejectedValueOnce(new Error('it declares nothing'))
    await expect(run().result).rejects.toThrow('2 of 2 example(s) failed')
    expect(runExample).not.toHaveBeenCalled()
  })

  it('should run only the examples the globs match, and fail when none does', async () => {
    vi.mocked(expandGlobs).mockResolvedValueOnce(['b.example.ts', 'README.md'])
    await run({ globs: ['b*'] }).result
    expect(ran()).toEqual(['b.example.ts'])
    vi.mocked(expandGlobs).mockResolvedValueOnce(['README.md'])
    await expect(run({ globs: ['*.md'] }).result).rejects.toThrow('No example file matches: *.md')
  })

  it('should run with since-push only the examples that the changes reach, and pass when they reach none', async () => {
    vi.mocked(getExamplesDependentOnChangesSinceBaseCommit).mockResolvedValueOnce(['b.example.ts'])
    await run({ opts: { sincePush: true } }).result
    expect(ran()).toEqual(['b.example.ts'])
    vi.mocked(getExamplesDependentOnChangesSinceBaseCommit).mockResolvedValueOnce([])
    const { result, logger } = run({ opts: { sincePush: true } })
    await expect(result).resolves.toBeUndefined()
    expect(logger.log.mock.calls).toEqual([['No example is reached by the changes.']])
  })

  it('should print one summary line, and with verbose also a line for each and what it prints', async () => {
    vi.mocked(runExample).mockResolvedValue('it printed this')
    const quiet = run()
    await quiet.result
    expect(quiet.logger.log.mock.calls.flat()).toEqual(['✅ 2 of 2 example(s) succeeded'])
    const verbose = run({ opts: { verbose: true } })
    await verbose.result
    const printed = verbose.logger.log.mock.calls.flat()
    for (const file of ['a.example.ts', 'b.example.ts']) {
      expect(printed.slice(printed.indexOf(`✅ ${file}`), printed.indexOf(`✅ ${file}`) + 2)).toEqual([
        `✅ ${file}`,
        'it printed this',
      ])
    }
    expect(printed.at(-1)).toBe('✅ 2 of 2 example(s) succeeded')
  })

  it('should give nothing', () => {
    expectTypeOf(runExamplesAction).returns.resolves.toBeVoid()
  })
})
