import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { createRequire } from 'node:module'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import resolveRunTargetToExecaCall from './resolveRunTargetToExecaCall'
import { vi } from 'vitest'

// A folder of fixture repos, one for each package manager, and installed packages with bins of each kind
const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'resolve-run-target-')))
const write = (file: string, content: string) => {
  fs.mkdirSync(path.dirname(path.join(base, file)), { recursive: true })
  fs.writeFileSync(path.join(base, file), content)
}
write('yarn/package.json', '{ "packageManager": "yarn@4.19.0" }')
write('pnpm/package.json', '{ "packageManager": "pnpm@9.0.0" }')
write('npm/package-lock.json', '{}')
write('bins/node_modules/js-bin/package.json', '{ "bin": "cli.js" }')
write('bins/node_modules/js-bin/cli.js', '')
write('bins/node_modules/shebang-bin/package.json', '{ "bin": { "sb": "bin/cli" } }')
write('bins/node_modules/shebang-bin/bin/cli', '#!/usr/bin/env node\n')
write('bins/node_modules/native-bin/package.json', '{ "bin": "native.cmd" }')
write('bins/node_modules/native-bin/native.cmd', '@echo off\r\n')

describe(resolveRunTargetToExecaCall.name, () => {
  beforeEach(() => vi.stubEnv('COREPACK_ROOT', undefined))
  afterEach(() => vi.unstubAllEnvs())
  afterAll(() => fs.rmSync(base, { recursive: true, force: true }))

  it('should give a program as execa takes it, with the options as they are', () => {
    const options = { cwd: base, all: true }
    expect(resolveRunTargetToExecaCall('git', ['status'], options)).toEqual({
      file: 'git',
      fileArguments: ['status'],
      options,
    })
  })

  it('should run a node file by execa node option, without the nodeOptions of this process unless given', () => {
    expect(resolveRunTargetToExecaCall({ node: 'a.js' }, ['x'], {})).toEqual({
      file: 'a.js',
      fileArguments: ['x'],
      options: { node: true, nodeOptions: [] },
    })
    expect(resolveRunTargetToExecaCall({ node: 'a.js' }, [], { nodeOptions: ['--no-warnings'] }).options).toEqual({
      node: true,
      nodeOptions: ['--no-warnings'],
    })
  })

  it('should run a TypeScript file with the tsx installed from cwd up loaded, before the nodeOptions given', () => {
    const tsx = pathToFileURL(createRequire(path.join(process.cwd(), 'package.json')).resolve('tsx')).href
    expect(resolveRunTargetToExecaCall({ ts: 'a.ts' }, ['x'], { nodeOptions: ['--no-warnings'] })).toEqual({
      file: 'a.ts',
      fileArguments: ['x'],
      options: { node: true, nodeOptions: ['--import', tsx, '--no-warnings'] },
    })
    // A cwd that is a file URL
    const byUrl = resolveRunTargetToExecaCall({ ts: 'a.ts' }, [], { cwd: pathToFileURL(process.cwd()) })
    expect(byUrl.options.nodeOptions).toEqual(['--import', tsx])
    expect(() => resolveRunTargetToExecaCall({ ts: 'a.ts' }, [], { cwd: base })).toThrow(
      `A TypeScript file is run with tsx, which is not installed in ${base} or a folder above it.`
    )
  })

  it('should run the bin of an installed package by node when it is a node script, and start it itself when not', () => {
    const cwd = path.join(base, 'bins')
    const bin = (name: string) => path.join(cwd, 'node_modules', name)
    expect(resolveRunTargetToExecaCall({ bin: 'js-bin' }, ['x'], { cwd })).toEqual({
      file: path.join(bin('js-bin'), 'cli.js'),
      fileArguments: ['x'],
      options: { cwd, node: true, nodeOptions: [] },
    })
    expect(resolveRunTargetToExecaCall({ bin: 'sb', of: 'shebang-bin' }, [], { cwd }).options.node).toBe(true)
    expect(resolveRunTargetToExecaCall({ bin: 'native-bin' }, ['x'], { cwd })).toEqual({
      file: path.join(bin('native-bin'), 'native.cmd'),
      fileArguments: ['x'],
      options: { cwd },
    })
    expect(() => resolveRunTargetToExecaCall({ bin: 'not-installed' }, [], { cwd })).toThrow('is not installed in')
  })

  it('should run a script by the package manager of the repo that cwd is in', () => {
    const script = (manager: string, args: string[]) => {
      const { file, fileArguments } = resolveRunTargetToExecaCall({ script: 'test' }, args, {
        cwd: path.join(base, manager),
      })
      return [file, ...fileArguments]
    }
    expect(script('yarn', ['--flag'])).toEqual(['yarn', 'run', 'test', '--flag'])
    expect(script('pnpm', ['--flag'])).toEqual(['pnpm', 'run', 'test', '--flag'])
    expect(script('npm', ['--flag'])).toEqual(['npm', 'run', 'test', '--', '--flag'])
    expect(script('npm', [])).toEqual(['npm', 'run', 'test'])
  })

  it('should fetch and run a package that is not installed by the package manager of the repo', () => {
    const dlx = (manager: string, target: { dlx: string; bin?: string }) => {
      const { file, fileArguments } = resolveRunTargetToExecaCall(target, ['.'], { cwd: path.join(base, manager) })
      return [file, ...fileArguments]
    }
    expect(dlx('yarn', { dlx: '@scope/cli@1' })).toEqual(['yarn', 'dlx', '-q', '-p', '@scope/cli@1', 'cli', '.'])
    expect(dlx('pnpm', { dlx: 'publint' })).toEqual(['pnpm', '--package=publint', 'dlx', 'publint', '.'])
    expect(dlx('npm', { dlx: '@arethetypeswrong/cli', bin: 'attw' })).toEqual([
      'npm',
      'exec',
      '--yes',
      '--package=@arethetypeswrong/cli',
      '--',
      'attw',
      '.',
    ])
  })

  it('should run a command line by the shell of the system, or the one named, and take no args', () => {
    expect(resolveRunTargetToExecaCall({ shell: 'echo hi' }, [], {})).toEqual({
      file: 'echo hi',
      fileArguments: [],
      options: { shell: true },
    })
    expect(resolveRunTargetToExecaCall({ shell: 'echo hi' }, [], { shell: false }).options.shell).toBe(true)
    expect(resolveRunTargetToExecaCall({ shell: 'echo hi' }, [], { shell: 'bash' }).options.shell).toBe('bash')
    const url = pathToFileURL('/bin/bash')
    expect(resolveRunTargetToExecaCall({ shell: 'echo hi' }, [], { shell: url }).options.shell).toBe(url)
    expect(() => resolveRunTargetToExecaCall({ shell: 'echo' }, ['hi'], {})).toThrow(TypeError)
  })
})
