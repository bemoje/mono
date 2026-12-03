import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getPackageManager } from '../getPackageManager'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'
import { vi } from 'vitest'

// Fixture repos, each saying its package manager its own way. No package manager is started: what is asserted is the
// program and the arguments each one gives.
const base = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'package-manager-')))
const repo = (name: string, files: Record<string, unknown>) => {
  const root = upath.join(base, name)
  for (const [file, content] of Object.entries(files)) {
    const filepath = upath.join(root, file)
    if (typeof content === 'string') {
      fs.outputFileSync(filepath, content)
    } else {
      fs.outputJsonSync(filepath, content)
    }
  }
  return root
}
const pnpmRepo = repo('pnpm', {
  'package.json': { name: 'root', packageManager: 'pnpm@9.15.0' },
  'libs/a/package.json': { name: '@fix/a' },
})
const npmRepo = repo('npm', { 'package.json': { name: 'root' }, 'package-lock.json': {} })
const yarnRepo = repo('yarn', { 'package.json': { name: 'root' }, 'yarn.lock': '' })
// The field says it before a lock file of the same folder; a nearer folder before a farther one
const both = repo('both', { 'package.json': { packageManager: 'pnpm@9.0.0' }, 'yarn.lock': '' })
const nested = repo('nested', {
  'package.json': { packageManager: 'yarn@4.19.0' },
  'inner/pnpm-lock.yaml': '',
  'inner/package.json': '{ not json',
  'other/package.json': { packageManager: 'bun@1.0.0' },
  'third/package.json': { packageManager: 42 },
})

describe(getPackageManager.name, () => {
  const corepackRoot = process.env.COREPACK_ROOT
  beforeEach(() => {
    delete process.env.COREPACK_ROOT
  })
  afterEach(() => {
    if (corepackRoot === undefined) {
      delete process.env.COREPACK_ROOT
    } else {
      process.env.COREPACK_ROOT = corepackRoot
    }
  })
  afterAll(() => fs.removeSync(base))

  describe('which one', () => {
    it('should know it by the packageManager field, from a folder of the repo up', () => {
      expect(getPackageManager(pnpmRepo).name).toBe('pnpm')
      expect(getPackageManager(upath.join(pnpmRepo, 'libs/a')).name).toBe('pnpm')
      expect(getPackageManager(both).name).toBe('pnpm')
    })

    it('should know it by the lock file where no field says, the nearest folder first', () => {
      expect(getPackageManager(npmRepo).name).toBe('npm')
      expect(getPackageManager(yarnRepo).name).toBe('yarn')
      expect(getPackageManager(upath.join(nested, 'inner')).name).toBe('pnpm')
      expect(getPackageManager(upath.join(nested, 'other')).name).toBe('yarn')
      expect(getPackageManager(upath.join(nested, 'third')).name).toBe('yarn')
    })

    it('should be npm where nothing says, and look from the current working directory by default', () => {
      const real = fs.existsSync
      const exists = vi.spyOn(fs, 'existsSync').mockImplementation((p) => String(p).startsWith(base) && real(p))
      try {
        expect(getPackageManager(upath.join(base, 'nowhere')).name).toBe('npm')
      } finally {
        exists.mockRestore()
      }
      expect(getPackageManager().name).toBe('yarn')
    })
  })

  describe('yarn', () => {
    const yarn = getPackageManager(yarnRepo)

    it('should give the program and the arguments of each intent', () => {
      const of = ({ program, args }: { program: string; args: readonly string[] }) => [program, ...args]
      expect(of(yarn.script('test', ['--flag']))).toEqual(['yarn', 'run', 'test', '--flag'])
      expect(of(yarn.script('test'))).toEqual(['yarn', 'run', 'test'])
      expect(of(yarn.package('@arethetypeswrong/cli', ['--pack', '.'], 'attw'))).toEqual([
        'yarn',
        'dlx',
        '-q',
        '-p',
        '@arethetypeswrong/cli',
        'attw',
        '--pack',
        '.',
      ])
      expect(of(yarn.package('@scope/cli@1'))).toEqual(['yarn', 'dlx', '-q', '-p', '@scope/cli@1', 'cli'])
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

    it('should say it as typed, and start the yarn of corepack with this node when corepack started this', () => {
      process.env.COREPACK_ROOT = '/corepack'
      expect(yarn.script('test', ['a b'])).toEqual({
        program: process.execPath,
        args: [upath.join('/corepack', 'dist', 'yarn.js'), 'run', 'test', 'a b'],
        typed: 'yarn run test a b',
      })
    })
  })

  describe('pnpm', () => {
    const pnpm = getPackageManager(pnpmRepo)

    it('should give the program and the arguments of each intent', () => {
      const of = ({ program, args }: { program: string; args: readonly string[] }) => [program, ...args]
      expect(of(pnpm.script('test', ['--flag']))).toEqual(['pnpm', 'run', 'test', '--flag'])
      expect(of(pnpm.package('publint', ['--strict']))).toEqual([
        'pnpm',
        '--package=publint',
        'dlx',
        'publint',
        '--strict',
      ])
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

    it('should start the pnpm of corepack with this node when corepack started this', () => {
      process.env.COREPACK_ROOT = '/corepack'
      expect(pnpm.install()).toEqual({
        program: process.execPath,
        args: [upath.join('/corepack', 'dist', 'pnpm.js'), 'install'],
        typed: 'pnpm install',
      })
    })
  })

  describe('npm', () => {
    const npm = getPackageManager(npmRepo)

    it('should give the program and the arguments of each intent', () => {
      const of = ({ program, args }: { program: string; args: readonly string[] }) => [program, ...args]
      expect(of(npm.script('test', ['--flag']))).toEqual(['npm', 'run', 'test', '--', '--flag'])
      expect(of(npm.script('test'))).toEqual(['npm', 'run', 'test'])
      expect(of(npm.package('@arethetypeswrong/cli', ['--pack', '.'], 'attw'))).toEqual([
        'npm',
        'exec',
        '--yes',
        '--package=@arethetypeswrong/cli',
        '--',
        'attw',
        '--pack',
        '.',
      ])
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

    it('should start the npm on the PATH also when corepack started this', () => {
      process.env.COREPACK_ROOT = '/corepack'
      expect(npm.install()).toEqual({ program: 'npm', args: ['install'], typed: 'npm install' })
    })
  })
})
