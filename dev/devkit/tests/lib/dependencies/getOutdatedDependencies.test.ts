import { PACKAGE_MANAGERS } from '../../../src/repo/packages/PACKAGE_MANAGERS'
import { RUN_FUNCTION_OF_PACKAGE_MANAGER } from '../../../src/repo/packages/RUN_FUNCTION_OF_PACKAGE_MANAGER'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getOutdatedDependencies } from '../../../src/lib/dependencies/getOutdatedDependencies'
import { getPackageManager } from '../../../src/repo/packages/getPackageManager'
import { getRootPackageJson } from '../../../src/repo/workspaces/getRootPackageJson'
import { getWorkspaces } from '../../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { readLockedPeers } from '../../../src/lib/dependencies/readLockedPeers'
import { runProgram } from '@bemoje/run/runProgram'
import { vi } from 'vitest'

vi.mock('@bemoje/run/runProgram', () => {
  return { runProgram: vi.fn() }
})
vi.mock('../../../src/repo/packages/RUN_FUNCTION_OF_PACKAGE_MANAGER', () => {
  return { RUN_FUNCTION_OF_PACKAGE_MANAGER: { yarn: vi.fn(), npm: vi.fn(), pnpm: vi.fn() } }
})
vi.mock('../../../src/repo/packages/getPackageManager')
vi.mock('../../../src/repo/workspaces/getWorkspaces')
vi.mock('../../../src/repo/workspaces/getRootPackageJson')
vi.mock('../../../src/lib/dependencies/readLockedPeers')

const NOW = new Date('2026-12-19T12:00:00.000Z')
const SEVEN_DAYS_BEFORE = '2026-12-12T12:00:00.000Z'

const gateSays = (stdout: string, failed = false) => {
  vi.mocked(RUN_FUNCTION_OF_PACKAGE_MANAGER.yarn).mockResolvedValueOnce({ failed, stdout, stderr: 'no' } as never)
}
const npmSays = (json: object | string, exitCode = 1, stderr = '') => {
  const stdout = typeof json === 'string' ? json : JSON.stringify(json)
  vi.mocked(runProgram).mockResolvedValueOnce({ failed: exitCode !== 0, exitCode, stdout, stderr } as never)
}
const registrySays = (times: Record<string, string>, failed = false) => {
  const stdout = JSON.stringify(times)
  vi.mocked(runProgram).mockResolvedValueOnce({
    failed,
    exitCode: failed ? 1 : 0,
    stdout,
    stderr: 'no net',
  } as never)
}
const OLD = '2026-01-01T00:00:00.000Z'
const row = (current: string | undefined, wanted: string, latest: string, dependent = 'a') => {
  return { current, wanted, latest, dependent, location: 'node_modules/x' }
}

describe(getOutdatedDependencies.name, () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
    vi.mocked(getPackageManager).mockReturnValue(PACKAGE_MANAGERS.yarn)
    vi.mocked(getRootPackageJson).mockResolvedValue({})
    vi.mocked(readLockedPeers).mockResolvedValue([])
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
        held: undefined,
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

  it('should neither patch nor hold a package that is only a property of every object', async () => {
    gateSays('0')
    npmSays({ constructor: row('1.0.0', '1.1.0', '1.1.0') })
    const [dependency] = (await getOutdatedDependencies({})).dependencies
    expect(dependency).toMatchObject({ name: 'constructor', isInRange: true, held: undefined })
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

  describe('a version that is ruled out', () => {
    const typescriptEslint = { package: 'typescript-eslint', peer: 'ts', range: '>=4.8.4 <6.1.0' }

    it('should be held by a hold from its bound on, and a newer version below the bound still offered', async () => {
      gateSays('0')
      npmSays({ node: row('24.1.0', '24.2.0', '26.0.0'), nodeTwo: row('24.1.0', '24.1.0', '26.0.0') })
      registrySays({ '24.2.0': OLD, '26.0.0': OLD })
      const holds = { node: { below: '25', why: 'the repo runs Node 24' }, nodeTwo: { below: '27', why: 'x' } }
      const [node, nodeTwo] = (await getOutdatedDependencies(holds)).dependencies
      expect(node).toMatchObject({
        isInRange: true,
        isBeyondRange: false,
        held: 'held below 25: the repo runs Node 24',
      })
      expect(nodeTwo).toMatchObject({ isInRange: false, isBeyondRange: true, held: undefined })
    })

    it('should hold the version in range too when the bound is at or below it', async () => {
      gateSays('0')
      npmSays({ x: row('1.0.0', '2.1.0', '2.1.0') })
      const [x] = (await getOutdatedDependencies({ x: { below: '2', why: 'w' } })).dependencies
      expect(x).toMatchObject({ isInRange: false, isBeyondRange: false, held: 'held below 2: w' })
    })

    it('should be held by a patch in the resolutions of the root, every version of it', async () => {
      gateSays('0')
      vi.mocked(getRootPackageJson).mockResolvedValue({
        resolutions: { 'tsup@npm:^9.0.0': 'patch:tsup@npm%3A9.0.0#~/.yarn/patches/tsup.patch', 'tar': '^8.0.2' },
      })
      npmSays({ tsup: row('9.0.0', '9.0.1', '10.0.0'), tar: row('8.0.0', '8.0.2', '8.0.2') })
      const [tar, tsup] = (await getOutdatedDependencies({})).dependencies
      expect(tar).toMatchObject({ name: 'tar', isInRange: true, held: undefined })
      expect(tsup).toMatchObject({
        name: 'tsup',
        isInRange: false,
        isBeyondRange: false,
        held: 'patched by .yarn/patches/tsup.patch',
      })
    })

    it('should be held when an installed package has a peer range that it is not in, and name who', async () => {
      gateSays('0')
      vi.mocked(readLockedPeers).mockResolvedValue([
        typescriptEslint,
        { ...typescriptEslint, package: 'a-plugin' },
        { ...typescriptEslint, package: 'a-plugin' },
        { package: 'p', peer: 'ts', range: '>=7.1' },
        { package: 'q', peer: 'ts', range: 'workspace:*' },
      ])
      npmSays({ ts: row('6.0.3', '6.0.3', '7.0.2') })
      registrySays({ '6.0.3': OLD, '7.0.2': OLD })
      const [ts] = (await getOutdatedDependencies({})).dependencies
      expect(ts).toMatchObject({
        isInRange: false,
        isBeyondRange: false,
        held: 'forbidden by a-plugin +1 (>=4.8.4 <6.1.0), p (>=7.1)',
      })
    })

    it('should leave a version that every peer range takes in offered', async () => {
      gateSays('0')
      vi.mocked(readLockedPeers).mockResolvedValue([{ package: 'p', peer: 'ts', range: '>=5' }])
      npmSays({ ts: row('6.0.3', '6.0.3', '7.0.2') })
      expect((await getOutdatedDependencies({})).dependencies[0]).toMatchObject({
        isBeyondRange: true,
        held: undefined,
      })
    })

    it('should read no peers from a package manager that cannot read its lock file', async () => {
      gateSays('0')
      vi.mocked(readLockedPeers).mockResolvedValue(undefined)
      npmSays({ ts: row('6.0.3', '6.0.3', '7.0.2') })
      expect((await getOutdatedDependencies({})).dependencies[0]).toMatchObject({ held: undefined })
    })
  })

  describe('the highest version allowed when latest is ruled out', () => {
    it('should offer the highest version between the range and a latest that a hold rules out', async () => {
      gateSays('10080')
      npmSays({ node: row('24.1.0', '24.2.0', '26.1.0') })
      registrySays({
        'created': OLD,
        'modified': OLD,
        '24.2.0': OLD,
        '25.0.0': OLD,
        '25.3.0': OLD,
        '25.4.0-rc.1': OLD,
        '25.5.0': '2026-12-18T00:00:00.000Z',
        '26.0.0': OLD,
        '26.1.0': OLD,
      })
      const [node] = (await getOutdatedDependencies({ node: { below: '26', why: 'the repo runs Node 24' } }))
        .dependencies
      expect(node).toMatchObject({
        wanted: '24.2.0',
        latest: '26.1.0',
        highestAllowed: '25.3.0',
        isBeyondRange: true,
        held: 'held below 26: the repo runs Node 24',
      })
      expect(vi.mocked(runProgram).mock.calls[1]).toEqual([
        'npm',
        ['view', 'node', 'time', '--json'],
        { reject: false },
      ])
    })

    it('should offer the highest version that a peer range takes in', async () => {
      gateSays('0')
      vi.mocked(readLockedPeers).mockResolvedValue([{ package: 'p', peer: 'ts', range: '<4' }])
      npmSays({ ts: row('2.0.0', '2.5.0', '4.1.0') })
      registrySays({ '2.5.0': OLD, '3.0.0': OLD, '3.9.2': OLD, '4.0.0': OLD, '4.1.0': OLD })
      const [ts] = (await getOutdatedDependencies({})).dependencies
      expect(ts).toMatchObject({ highestAllowed: '3.9.2', isBeyondRange: true, held: 'forbidden by p (<4)' })
    })

    it('should leave a package only held when no version beyond the range is allowed', async () => {
      gateSays('0')
      npmSays({ node: row('24.1.0', '24.2.0', '26.1.0') })
      registrySays({ '24.2.0': OLD, '26.0.0': OLD, '26.1.0': OLD })
      const [node] = (await getOutdatedDependencies({ node: { below: '25', why: 'w' } })).dependencies
      expect(node).toMatchObject({ highestAllowed: undefined, isBeyondRange: false, held: 'held below 25: w' })
    })

    it('should ask the registry for nothing when latest is offered, held only in range, or patched', async () => {
      gateSays('0')
      vi.mocked(getRootPackageJson).mockResolvedValue({
        resolutions: { 'tsup@npm:^9.0.0': 'patch:tsup@npm%3A9.0.0#x' },
      })
      npmSays({
        free: row('1.0.0', '1.1.0', '3.0.0'),
        inRange: row('1.0.0', '1.1.0', '1.1.0'),
        tsup: row('9.0.0', '9.0.1', '10.0.0'),
      })
      const dependencies = (await getOutdatedDependencies({ inRange: { below: '1', why: 'w' } })).dependencies
      expect(vi.mocked(runProgram)).toHaveBeenCalledTimes(1)
      expect(
        dependencies.map((dependency) => {
          return dependency.highestAllowed
        })
      ).toEqual([undefined, undefined, undefined])
    })

    it('should ask for each such package at once, and throw when the registry cannot be asked', async () => {
      gateSays('0')
      npmSays({ a: row('1.0.0', '1.0.0', '3.0.0'), b: row('1.0.0', '1.0.0', '3.0.0') })
      registrySays({ '2.0.0': OLD })
      registrySays({}, true)
      await expect(
        getOutdatedDependencies({ a: { below: '3', why: 'w' }, b: { below: '3', why: 'w' } })
      ).rejects.toThrow('Could not ask npm for the versions of b.\nno net')
      expect(vi.mocked(runProgram)).toHaveBeenCalledTimes(3)
    })
  })

  it('should throw when the gate cannot be read, and not ask npm', async () => {
    gateSays('', true)
    await expect(getOutdatedDependencies()).rejects.toThrow(
      'Could not read the age gate of the package manager (yarn config get npmMinimalAgeGate).\nno'
    )
    expect(runProgram).not.toHaveBeenCalled()
  })

  it('should take a package named error for a package, not for an error of npm', async () => {
    gateSays('0')
    npmSays({ error: row('1.0.0', '1.0.1', '1.0.1') })
    const { dependencies } = await getOutdatedDependencies()
    expect(dependencies).toMatchObject([{ name: 'error' }])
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
