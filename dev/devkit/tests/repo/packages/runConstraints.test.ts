import { PACKAGE_MANAGERS } from '../../../src/repo/packages/PACKAGE_MANAGERS'
import { RUN_FUNCTION_OF_PACKAGE_MANAGER } from '../../../src/repo/packages/RUN_FUNCTION_OF_PACKAGE_MANAGER'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getPackageManager } from '../../../src/repo/packages/getPackageManager'
import { it } from 'vitest'
import { runConstraints } from '../../../src/repo/packages/runConstraints'
import { vi } from 'vitest'

vi.mock('../../../src/repo/packages/RUN_FUNCTION_OF_PACKAGE_MANAGER', () => {
  return { RUN_FUNCTION_OF_PACKAGE_MANAGER: { yarn: vi.fn(), npm: vi.fn(), pnpm: vi.fn() } }
})
vi.mock('../../../src/repo/packages/getPackageManager')

describe(runConstraints.name, () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('should start the constraints check of yarn with the options given, and give its run', async () => {
    vi.mocked(getPackageManager).mockReturnValue(PACKAGE_MANAGERS.yarn)
    const run = { failed: true, exitCode: 1 }
    vi.mocked(RUN_FUNCTION_OF_PACKAGE_MANAGER.yarn).mockResolvedValue(run as never)
    await expect(runConstraints({ reject: false })).resolves.toBe(run)
    expect(RUN_FUNCTION_OF_PACKAGE_MANAGER.yarn).toHaveBeenCalledExactlyOnceWith(['constraints'], {
      reject: false,
    })
  })

  it('should start it with --fix for fix, which is not an option of the run', async () => {
    vi.mocked(getPackageManager).mockReturnValue(PACKAGE_MANAGERS.yarn)
    await runConstraints({ fix: true, reject: false })
    expect(RUN_FUNCTION_OF_PACKAGE_MANAGER.yarn).toHaveBeenCalledExactlyOnceWith(['constraints', '--fix'], {
      reject: false,
    })
  })

  it('should run nothing, and give nothing, for a package manager without constraints', async () => {
    for (const name of ['pnpm', 'npm'] as const) {
      vi.mocked(getPackageManager).mockReturnValue(PACKAGE_MANAGERS[name])
      await expect(runConstraints()).resolves.toBeUndefined()
    }
    expect(RUN_FUNCTION_OF_PACKAGE_MANAGER.pnpm).not.toHaveBeenCalled()
    expect(RUN_FUNCTION_OF_PACKAGE_MANAGER.npm).not.toHaveBeenCalled()
  })
})
