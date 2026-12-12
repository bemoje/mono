import type { ProgramCall } from '../types/ProgramCall'
import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getPackageManager } from '../getPackageManager'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

// Fixture repos, each saying its package manager its own way (how it is found is tested by findPackageManagerOfFolder
// of @bemoje/run). No package manager is started: what is asserted is the package manager and the arguments each one gives.
const base = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'package-manager-')))
const repo = (name: string, files: Record<string, unknown>) => {
  const root = upath.join(base, name)
  for (const [file, content] of Object.entries(files)) {
    fs.outputJsonSync(upath.join(root, file), content)
  }
  return root
}
const pnpmRepo = repo('pnpm', {
  'package.json': { name: 'root', packageManager: 'pnpm@9.15.0' },
  'libs/a/package.json': { name: '@fix/a' },
})
const npmRepo = repo('npm', { 'package.json': { name: 'root' }, 'package-lock.json': {} })
const yarnRepo = repo('yarn', { 'package.json': { name: 'root' }, 'yarn.lock': {} })
const of = ({ packageManager, args }: ProgramCall) => {
  return [packageManager, ...args]
}

describe(getPackageManager.name, () => {
  afterAll(() => {
    return fs.removeSync(base)
  })

  it('should be the one of the repo that a folder is in, by default the current working directory', () => {
    expect(getPackageManager(upath.join(pnpmRepo, 'libs/a')).name).toBe('pnpm')
    expect(getPackageManager(npmRepo).name).toBe('npm')
    expect(getPackageManager(yarnRepo).name).toBe('yarn')
    expect(getPackageManager().name).toBe('yarn')
  })

  describe('yarn', () => {
    const yarn = getPackageManager(yarnRepo)

    it('should give the program and the arguments of each intent', () => {
      expect(of(yarn.install())).toEqual(['yarn', 'install'])
      expect(of(yarn.install({ frozen: true }))).toEqual(['yarn', 'install', '--immutable'])
      expect(of(yarn.clearCache())).toEqual(['yarn', 'cache', 'clean'])
      expect(of(yarn.inWorkspace('@fix/a', ['run', 'test']))).toEqual([
        'yarn',
        'workspace',
        '@fix/a',
        'run',
        'test',
      ])
      expect(of(yarn.inWorkspaces(['@fix/a', '@fix/b'], ['run', 'build']))).toEqual([
        'yarn',
        'workspaces',
        'foreach',
        '--all',
        '--topological',
        '--verbose',
        '--include',
        '@fix/a',
        '--include',
        '@fix/b',
        'run',
        'build',
      ])
      expect(of(yarn.inWorkspaces(['@fix/a'], ['test'], { parallel: true }))).toEqual([
        'yarn',
        'workspaces',
        'foreach',
        '--all',
        '--topological',
        '--verbose',
        '--parallel',
        '--jobs',
        '10',
        '--include',
        '@fix/a',
        'test',
      ])
      expect(of(yarn.add('@fix/a', ['x@^1.0.0']))).toEqual(['yarn', 'workspace', '@fix/a', 'add', 'x@^1.0.0'])
      expect(of(yarn.add('@fix/a', ['x@^1.0.0'], { dev: true }))).toEqual([
        'yarn',
        'workspace',
        '@fix/a',
        'add',
        'x@^1.0.0',
        '-D',
      ])
      expect(of(yarn.remove('@fix/a', ['x']))).toEqual(['yarn', 'workspace', '@fix/a', 'remove', 'x'])
      expect(yarn.workspaceRange).toBe('workspace:^')
    })

    it('should give its name, by which its function of @bemoje/run is picked, and say it as typed', () => {
      expect(yarn.inWorkspace('@fix/a', ['run', 'a b'])).toEqual({
        packageManager: 'yarn',
        args: ['workspace', '@fix/a', 'run', 'a b'],
        typed: 'yarn workspace @fix/a run a b',
      })
    })
  })

  describe('pnpm', () => {
    const pnpm = getPackageManager(pnpmRepo)

    it('should give the program and the arguments of each intent', () => {
      expect(of(pnpm.install())).toEqual(['pnpm', 'install'])
      expect(of(pnpm.install({ frozen: true }))).toEqual(['pnpm', 'install', '--frozen-lockfile'])
      expect(of(pnpm.clearCache())).toEqual(['pnpm', 'store', 'prune'])
      expect(of(pnpm.inWorkspace('@fix/a', ['run', 'test']))).toEqual([
        'pnpm',
        '--filter',
        '@fix/a',
        'run',
        'test',
      ])
      expect(of(pnpm.inWorkspaces(['@fix/a', '@fix/b'], ['run', 'build']))).toEqual([
        'pnpm',
        '--recursive',
        '--workspace-concurrency=1',
        '--filter',
        '@fix/a',
        '--filter',
        '@fix/b',
        'run',
        'build',
      ])
      expect(of(pnpm.inWorkspaces(['@fix/a'], ['test'], { parallel: true }))).toEqual([
        'pnpm',
        '--recursive',
        '--workspace-concurrency=10',
        '--filter',
        '@fix/a',
        'test',
      ])
      expect(of(pnpm.add('@fix/a', ['x@^1.0.0']))).toEqual(['pnpm', '--filter', '@fix/a', 'add', 'x@^1.0.0'])
      expect(of(pnpm.add('@fix/a', ['x@^1.0.0'], { dev: true }))).toEqual([
        'pnpm',
        '--filter',
        '@fix/a',
        'add',
        'x@^1.0.0',
        '--save-dev',
      ])
      expect(of(pnpm.remove('@fix/a', ['x']))).toEqual(['pnpm', '--filter', '@fix/a', 'remove', 'x'])
      expect(pnpm.workspaceRange).toBe('workspace:^')
    })
  })

  describe('npm', () => {
    const npm = getPackageManager(npmRepo)

    it('should give the program and the arguments of each intent', () => {
      expect(of(npm.install())).toEqual(['npm', 'install'])
      expect(of(npm.install({ frozen: true }))).toEqual(['npm', 'ci'])
      expect(of(npm.clearCache())).toEqual(['npm', 'cache', 'clean', '--force'])
      expect(of(npm.inWorkspace('@fix/a', ['run', 'test']))).toEqual([
        'npm',
        '--workspace',
        '@fix/a',
        'run',
        'test',
      ])
      expect(of(npm.inWorkspaces(['@fix/a', '@fix/b'], ['run', 'build'], { parallel: true }))).toEqual([
        'npm',
        '--workspace',
        '@fix/a',
        '--workspace',
        '@fix/b',
        'run',
        'build',
      ])
      expect(of(npm.add('@fix/a', ['x@*']))).toEqual(['npm', 'install', 'x@*', '--workspace', '@fix/a'])
      expect(of(npm.add('@fix/a', ['x@^1.0.0'], { dev: true }))).toEqual([
        'npm',
        'install',
        'x@^1.0.0',
        '--workspace',
        '@fix/a',
        '--save-dev',
      ])
      expect(of(npm.remove('@fix/a', ['x']))).toEqual(['npm', 'uninstall', 'x', '--workspace', '@fix/a'])
      expect(npm.workspaceRange).toBe('*')
    })
  })
})
