import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'
import { confirm } from '@clack/prompts'
import { executeScripts } from '../../src/internal/executeScripts'
import { runProgram } from '@bemoje/run/runProgram'

vi.mock('@clack/prompts', () => {
  return { confirm: vi.fn() }
})
vi.mock('@bemoje/run/runProgram', () => {
  return { runProgram: vi.fn() }
})

describe(executeScripts.name, () => {
  const argv = process.argv
  const scriptArgs = ['--watch', '', ' a ']

  beforeEach(() => {
    process.argv = ['node', 'pkg-runner', ...scriptArgs]
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.mocked(runProgram).mockResolvedValue({ exitCode: 0 } as never)
  })

  afterEach(() => {
    process.argv = argv
    vi.restoreAllMocks()
    vi.clearAllMocks()
  })

  it('should give the program every argument unchanged', async () => {
    await executeScripts(['dev'], 'npm')
    expect(runProgram).toHaveBeenCalledWith('npm', ['run', 'dev', '--', ...scriptArgs], expect.anything())
  })

  it('should show what it runs, when asking and before the run', async () => {
    vi.mocked(confirm).mockResolvedValue(true)
    await executeScripts(['dev', 'test'], 'pnpm')
    expect(vi.mocked(confirm).mock.calls[0]![0].message).toContain('pnpm run ')
    expect(console.log).toHaveBeenCalledWith('>>', expect.stringContaining("pnpm run test --watch '' ' a '"))
    expect(runProgram).toHaveBeenCalledTimes(2)
  })

  it('should run nothing when the answer is no', async () => {
    vi.mocked(confirm).mockResolvedValue(false)
    await executeScripts(['dev', 'test'], 'yarn')
    expect(runProgram).not.toHaveBeenCalled()
  })
})
