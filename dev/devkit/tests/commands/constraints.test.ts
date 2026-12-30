import type { DependencyRange } from '../../src/lib/dependencies/DependencyRange'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { checkWorkspaceFiles } from '../../src/repo/workspaces/checkWorkspaceFiles'
import { constraintsAction } from '../../src/commands/constraints'
import { createRunContext } from '../helpers/createRunContext'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getDependencyRanges } from '../../src/lib/dependencies/getDependencyRanges'
import { getHeldRangeWarnings } from '../../src/lib/dependencies/getHeldRangeWarnings'
import { it } from 'vitest'
import { runConstraints } from '../../src/repo/packages/runConstraints'
import { runInstall } from '../../src/repo/packages/runInstall'
import { vi } from 'vitest'

vi.mock('../../src/repo/workspaces/checkWorkspaceFiles')
vi.mock('../../src/repo/packages/runConstraints')
vi.mock('../../src/repo/packages/runInstall')
vi.mock('../../src/lib/dependencies/getDependencyRanges')
vi.mock('../../src/lib/dependencies/getHeldRangeWarnings')

const range = (workspace: string, range: string): DependencyRange => {
  return { workspace, field: 'dependencies', name: 'x', range }
}
const ok = { failed: false, exitCode: 0 } as never
const failed = (exitCode: number) => {
  return { failed: true, exitCode } as never
}

let warned: string[] = []

async function run() {
  const logger = { log: vi.fn(), warn: vi.fn() }
  await constraintsAction(createRunContext<Parameters<typeof constraintsAction>[0]>({ logger }))
  warned = logger.warn.mock.calls.flat()
  return logger.log.mock.calls.flat().join('\n')
}

describe(constraintsAction.name, () => {
  beforeEach(() => {
    vi.mocked(getHeldRangeWarnings).mockReturnValue([])
  })

  afterEach(() => {
    vi.resetAllMocks()
    process.exitCode = undefined
  })

  it('should fix, install nothing and pass when no range changed', async () => {
    vi.mocked(getDependencyRanges).mockReturnValue([range('a', '^1.0.0')])
    vi.mocked(runConstraints).mockResolvedValue(ok)
    expect(await run()).toBe('')
    expect(runConstraints).toHaveBeenCalledExactlyOnceWith({ fix: true, stdio: 'inherit', reject: false })
    expect(runInstall).not.toHaveBeenCalled()
    expect(process.exitCode).toBe(0)
  })

  it('should not start yarn when a package.json is behind a link out of the repo', async () => {
    vi.mocked(checkWorkspaceFiles).mockImplementation(() => {
      throw new Error('libs/a is a link')
    })
    await expect(run()).rejects.toThrow('libs/a is a link')
    expect(checkWorkspaceFiles).toHaveBeenCalledExactlyOnceWith(['package.json'])
    expect(runConstraints).not.toHaveBeenCalled()
  })

  it('should name each package that got a new range and where, then install', async () => {
    vi.mocked(getDependencyRanges)
      .mockReturnValueOnce([range('a', '^1.0.0'), range('b', '^2.0.0'), range('c', '^2.0.0')])
      .mockReturnValueOnce([range('a', '^2.0.0'), range('b', '^2.0.0'), range('c', '^2.0.0')])
    vi.mocked(runConstraints).mockResolvedValue(ok)
    vi.mocked(runInstall).mockResolvedValue(ok)
    expect(await run()).toBe('Constraints changed 1 package:\n  x -> ^2.0.0: a (^1.0.0)')
    expect(runInstall).toHaveBeenCalledOnce()
    expect(process.exitCode).toBe(0)
  })

  it('should fail with the exit code of the install', async () => {
    vi.mocked(getDependencyRanges)
      .mockReturnValueOnce([range('a', '^1.0.0')])
      .mockReturnValueOnce([range('a', '^2.0.0')])
    vi.mocked(runConstraints).mockResolvedValue(ok)
    vi.mocked(runInstall).mockResolvedValue(failed(3))
    await run()
    expect(process.exitCode).toBe(3)
  })

  it('should install after a change, and then fail, when a rule is left that the fix cannot mend', async () => {
    vi.mocked(getDependencyRanges)
      .mockReturnValueOnce([range('a', '^1.0.0')])
      .mockReturnValueOnce([range('a', '^2.0.0')])
    vi.mocked(runConstraints).mockResolvedValue(failed(1))
    vi.mocked(runInstall).mockResolvedValue(ok)
    await run()
    expect(runInstall).toHaveBeenCalledOnce()
    expect(process.exitCode).toBe(1)
  })

  it('should fail, and install nothing, when a rule is left and no range changed', async () => {
    vi.mocked(getDependencyRanges).mockReturnValue([range('a', '^1.0.0')])
    vi.mocked(runConstraints).mockResolvedValue(failed(1))
    await run()
    expect(process.exitCode).toBe(1)
    expect(runInstall).not.toHaveBeenCalled()
  })

  it('should say so and pass when the package manager has no constraints', async () => {
    vi.mocked(getDependencyRanges).mockReturnValue([])
    vi.mocked(runConstraints).mockResolvedValue(undefined)
    expect(await run()).toContain('no constraints')
    expect(process.exitCode).toBeUndefined()
  })

  it('should warn on stderr for a held package past its hold, in the ranges after the fix, and keep the exit code', async () => {
    vi.mocked(getDependencyRanges)
      .mockReturnValueOnce([range('a', '^1.0.0')])
      .mockReturnValueOnce([range('a', '^1.0.0')])
    vi.mocked(getHeldRangeWarnings).mockReturnValue(['a: x ^1.0.0 is at or past the hold below 1: why'])
    vi.mocked(runConstraints).mockResolvedValue(ok)
    await run()
    expect(getHeldRangeWarnings).toHaveBeenCalledExactlyOnceWith([range('a', '^1.0.0')])
    expect(warned).toEqual(['warning: a: x ^1.0.0 is at or past the hold below 1: why'])
    expect(process.exitCode).toBe(0)
  })

  it('should warn of nothing when the held packages are declared below their bounds', async () => {
    vi.mocked(getDependencyRanges).mockReturnValue([range('a', '^1.0.0')])
    vi.mocked(getHeldRangeWarnings).mockReturnValue([])
    vi.mocked(runConstraints).mockResolvedValue(ok)
    await run()
    expect(warned).toEqual([])
  })
})
