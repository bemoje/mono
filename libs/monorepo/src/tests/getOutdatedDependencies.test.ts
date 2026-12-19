import { PACKAGE_MANAGERS } from '../internal/PACKAGE_MANAGERS'
import { RUN_FUNCTION_OF_PACKAGE_MANAGER } from '../RUN_FUNCTION_OF_PACKAGE_MANAGER'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getOutdatedDependencies } from '../getOutdatedDependencies'
import { getPackageManager } from '../getPackageManager'
import { getWorkspaces } from '../getWorkspaces'
import { it } from 'vitest'
import { runProgram } from '@bemoje/run/runProgram'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runProgram', () => {
  return { runProgram: vi.fn() }
})
vi.mock('../RUN_FUNCTION_OF_PACKAGE_MANAGER', () => {
  return { RUN_FUNCTION_OF_PACKAGE_MANAGER: { yarn: vi.fn(), npm: vi.fn(), pnpm: vi.fn() } }
})
vi.mock('../getPackageManager')
vi.mock('../getWorkspaces')

const NOW = new Date('2026-12-19T12:00:00.000Z')
const SEVEN_DAYS_BEFORE = '2026-12-12T12:00:00.000Z'

const gateSays = (stdout: string, failed = false) => {
  vi.mocked(RUN_FUNCTION_OF_PACKAGE_MANAGER.yarn).mockResolvedValueOnce({ failed, stdout, stderr: 'no' } as never)
}
const npmSays = (json: object | string, exitCode = 1, stderr = '') => {
  const stdout = typeof json === 'string' ? json : JSON.stringify(json)
  vi.mocked(runProgram).mockResolvedValueOnce({ failed: exitCode !== 0, exitCode, stdout, stderr } as never)
}
const row = (current: string | undefined, wanted: string, latest: string, dependent = 'a') => {
  return { current, wanted, latest, dependent, location: 'node_modules/x' }
}

describe(getOutdatedDependencies.name, () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
    vi.mocked(getPackageManager).mockReturnValue(PACKAGE_MANAGERS.yarn)
    vi.mocked(getWorkspaces).mockReturnValue([
      { isPrivate: false, packageJson: { dependencies: { lib: '^1.0.0' }, devDependencies: { dev: '^1.0.0' } } },
      { isPrivate: true, packageJson: { dependencies: { app: '^1.0.0' } } },
    ] as never)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.resetAllMocks()
  })

  it('should ask npm for no version younger than the age gate, and give one entry a package by name', async () => {
    gateSays('10080\n')
    npmSays({
      lib: row('1.0.0', '1.2.0', '1.2.0'),
      both: [row('2.0.0', '2.1.0', '3.0.0', 'a'), row('2.0.0', '2.1.0', '3.0.0', 'b')],
      app: row('1.0.0', '1.0.0', '2.0.0'),
      dev: row('1.0.0', '1.0.1', '1.0.1'),
    })
    const { ageGateMinutes, dependencies } = await getOutdatedDependencies()
    expect(ageGateMinutes).toBe(10_080)
    expect(vi.mocked(RUN_FUNCTION_OF_PACKAGE_MANAGER.yarn).mock.calls[0][0]).toEqual([
      'config',
      'get',
      'npmMinimalAgeGate',
    ])
    expect(vi.mocked(runProgram).mock.calls[0]).toEqual([
      'npm',
      ['outdated', '--json', '--workspaces', '--include-workspace-root', '--before', SEVEN_DAYS_BEFORE],
      { reject: false },
    ])
    expect(dependencies).toEqual([
      {
        name: 'app',
        installed: '1.0.0',
        wanted: '1.0.0',
        latest: '2.0.0',
        dependents: 1,
        isPublishedDependency: false,
        isInRange: false,
        isBeyondRange: true,
      },
      {
        name: 'both',
        installed: '2.0.0',
        wanted: '2.1.0',
        latest: '3.0.0',
        dependents: 2,
        isPublishedDependency: false,
        isInRange: true,
        isBeyondRange: true,
      },
      {
        name: 'dev',
        installed: '1.0.0',
        wanted: '1.0.1',
        latest: '1.0.1',
        dependents: 1,
        isPublishedDependency: false,
        isInRange: true,
        isBeyondRange: false,
      },
      {
        name: 'lib',
        installed: '1.0.0',
        wanted: '1.2.0',
        latest: '1.2.0',
        dependents: 1,
        isPublishedDependency: true,
        isInRange: true,
        isBeyondRange: false,
      },
    ])
  })

  it('should give the lowest installed and the highest wanted and latest of a package installed twice', async () => {
    gateSays('0')
    npmSays({ lib: [row('1.10.0', '1.10.1', '1.10.1', 'a'), row('1.9.0', '1.9.5', '1.10.1', 'b')] })
    const [lib] = (await getOutdatedDependencies()).dependencies
    expect(lib).toMatchObject({ installed: '1.9.0', wanted: '1.10.1', latest: '1.10.1', dependents: 2 })
    expect(lib).toMatchObject({ isInRange: true, isBeyondRange: true })
  })

  it('should leave out what has no newer version within the gate, and what npm gives no versions of', async () => {
    gateSays('10080')
    npmSays({
      young: row('1.0.5', '1.0.4', '1.0.4'),
      git: row('1.0.0', 'git', 'git'),
      linked: row('linked', '1.0.0', '1.0.0'),
    })
    expect((await getOutdatedDependencies()).dependencies).toEqual([])
  })

  it('should give a package that is not installed as a step within its range', async () => {
    gateSays('0')
    npmSays({ lib: row(undefined, '1.0.0', '1.0.0') })
    expect((await getOutdatedDependencies()).dependencies[0]).toMatchObject({
      installed: undefined,
      isInRange: true,
    })
  })

  it('should give nothing when npm finds nothing outdated', async () => {
    gateSays('0')
    npmSays('', 0)
    expect(await getOutdatedDependencies()).toEqual({ ageGateMinutes: 0, dependencies: [] })
  })

  it('should read a gate that is not set as none, and one in days as minutes', async () => {
    vi.mocked(getPackageManager).mockReturnValue(PACKAGE_MANAGERS.npm)
    vi.mocked(RUN_FUNCTION_OF_PACKAGE_MANAGER.npm).mockResolvedValueOnce({
      failed: false,
      stdout: 'null',
    } as never)
    npmSays('{}', 0)
    expect((await getOutdatedDependencies()).ageGateMinutes).toBe(0)
    vi.mocked(RUN_FUNCTION_OF_PACKAGE_MANAGER.npm).mockResolvedValueOnce({ failed: false, stdout: '2' } as never)
    npmSays('{}', 0)
    expect((await getOutdatedDependencies()).ageGateMinutes).toBe(2880)
  })

  it('should throw when the gate cannot be read, and not ask npm', async () => {
    gateSays('', true)
    await expect(getOutdatedDependencies()).rejects.toThrow(
      'Could not read the age gate of the package manager (yarn config get npmMinimalAgeGate).\nno'
    )
    expect(runProgram).not.toHaveBeenCalled()
  })

  it('should throw when npm cannot be asked', async () => {
    gateSays('0')
    npmSays({ error: { code: 'ECONNREFUSED' } }, 1, 'npm error code ECONNREFUSED')
    await expect(getOutdatedDependencies()).rejects.toThrow(
      'Could not ask npm which dependencies are outdated.\nnpm error code ECONNREFUSED'
    )
    gateSays('0')
    npmSays('not json', 1, 'npm error')
    await expect(getOutdatedDependencies()).rejects.toThrow('Could not ask npm which dependencies are outdated.')
    gateSays('0')
    npmSays('{}', 2, 'npm crashed')
    await expect(getOutdatedDependencies()).rejects.toThrow('npm crashed')
  })
})
