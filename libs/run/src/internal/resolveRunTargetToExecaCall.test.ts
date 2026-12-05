import type { Options } from 'execa'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { createRequire } from 'node:module'
import { describe } from 'vitest'
import { expect } from 'vitest'
import findBashOfGitForWindows from './findBashOfGitForWindows'
import findProgramOnPathOfChild from './findProgramOnPathOfChild'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import platform from './platform'
import resolveRunTargetToExecaCall from './resolveRunTargetToExecaCall'
import { vi } from 'vitest'

// A folder of fixture repos, one for each package manager, installed packages with bins of each kind, and files
const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'resolve-run-target-')))
const write = (file: string, content = '') => {
  fs.mkdirSync(path.dirname(path.join(base, file)), { recursive: true })
  fs.writeFileSync(path.join(base, file), content)
  return path.join(base, file)
}
write('yarn/package.json', '{ "packageManager": "yarn@4.19.0" }')
write('pnpm/package.json', '{ "packageManager": "pnpm@9.0.0" }')
write('npm/package-lock.json', '{}')
write('bins/node_modules/js-bin/package.json', '{ "bin": "cli.js" }')
write('bins/node_modules/js-bin/cli.js')
write('bins/node_modules/shebang-bin/package.json', '{ "bin": { "sb": "bin/cli" } }')
write('bins/node_modules/shebang-bin/bin/cli', '#!/usr/bin/env -S node --no-warnings\n')
write('bins/node_modules/native-bin/package.json', '{ "bin": "native.cmd" }')
write('bins/node_modules/native-bin/native.cmd', '@echo off\r\n')
const tsx = pathToFileURL(createRequire(path.join(process.cwd(), 'package.json')).resolve('tsx')).href
const isWindows = process.platform === 'win32'

describe(resolveRunTargetToExecaCall.name, () => {
  beforeEach(() => vi.stubEnv('COREPACK_ROOT', undefined))
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })
  afterAll(() => fs.rmSync(base, { recursive: true, force: true }))

  it('should give a program as execa takes it, with the options as they are', () => {
    const options = { cwd: base, all: true }
    expect(resolveRunTargetToExecaCall('git', ['status'], options)).toEqual({
      file: 'git',
      fileArguments: ['status'],
      options,
    })
  })

  it('should run a file by its extension, from cwd', () => {
    const file = (name: string, options: Options = { cwd: base }) => {
      write(name)
      return resolveRunTargetToExecaCall({ file: name }, ['x'], options) as {
        file: string
        fileArguments: string[]
        options: Options
      }
    }
    expect(file('a.mjs')).toEqual({
      file: path.join(base, 'a.mjs'),
      fileArguments: ['x'],
      options: { cwd: base, node: true, nodeOptions: [], ipc: false },
    })
    expect(file('a.CJS', { cwd: base, nodeOptions: ['--no-warnings'] }).options.nodeOptions).toEqual([
      '--no-warnings',
    ])
    expect(file('a.js').options.node).toBe(true)
    // A cwd that is a file URL counts as its path
    expect(file('b.js', { cwd: pathToFileURL(base) }).file).toBe(path.join(base, 'b.js'))
    // TypeScript: tsx is found from cwd up, here from the repo
    const ts = (name: string) =>
      resolveRunTargetToExecaCall({ file: write(name) }, [], { nodeOptions: ['--no-warnings'] }).options
        .nodeOptions
    expect(ts('b.ts')).toEqual(['--import', tsx, '--no-warnings'])
    expect(ts('b.cts')).toEqual(['--import', tsx, '--no-warnings'])
    expect(() => file('c.ts')).toThrow(
      `A TypeScript file is run with tsx, which is not installed in ${base} or a folder above it.`
    )
    // A bash file: by bash with the file as its argument, and on Windows by Git's bash, arguments by the environment
    if (isWindows) {
      expect(file('a.sh').fileArguments.at(-1)).toBe('bash')
      expect(file('a.bash').options).toHaveProperty('env')
    }
    vi.spyOn(platform, 'isWindows').mockReturnValue(false)
    for (const name of ['a.sh', 'a.bash']) {
      expect(file(name)).toEqual({
        file: 'bash',
        fileArguments: [path.join(base, name), 'x'],
        options: { cwd: base },
      })
    }
    vi.mocked(platform.isWindows).mockRestore()
    if (findProgramOnPathOfChild('pwsh', {})) {
      expect(file('a.ps1').fileArguments.slice(-3)).toEqual(['-File', path.join(base, 'a.ps1'), 'x'])
    } else {
      expect(() => file('a.ps1')).toThrow('PowerShell 7 (pwsh) is not on the PATH')
    }
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    expect(file('a.cmd')).toEqual({ file: path.join(base, 'a.cmd'), fileArguments: ['x'], options: { cwd: base } })
    expect(() => resolveRunTargetToExecaCall({ file: 'missing.js' }, [], { cwd: base })).toThrow(
      `The file ${path.join(base, 'missing.js')} is not found.`
    )
  })

  it('should run a file with a shebang by the interpreter it names, after the arguments the shebang gives it', () => {
    let count = 0
    const callOf = (content: string, options: Options = { cwd: base }) => {
      const file = write(`shebang/tool-${count++}`, content)
      return { file, call: resolveRunTargetToExecaCall({ file }, ['x'], options) }
    }
    const node = callOf('#!/usr/bin/env node\n')
    expect(node.call).toEqual({
      file: node.file,
      fileArguments: ['x'],
      options: { cwd: base, node: true, nodeOptions: [], ipc: false },
    })
    expect(callOf('#!/usr/bin/env -S node --no-warnings\n').call.options.nodeOptions).toEqual(['--no-warnings'])
    // Elsewhere by its name on the PATH, also bash and sh
    const env = { PATH: path.join(base, 'interpreters') }
    for (const name of ['bash', 'my-interpreter']) {
      fs.chmodSync(write(isWindows ? `interpreters/${name}.cmd` : `interpreters/${name}`), 0o755)
    }
    vi.spyOn(platform, 'isWindows').mockReturnValue(false)
    const bash = callOf('#!/bin/bash -e\n', { env })
    expect(bash.call).toEqual({ file: 'bash', fileArguments: ['-e', bash.file, 'x'], options: { env } })
    const other = callOf('#!/usr/bin/env -S my-interpreter --flag\n', { env })
    expect(other.call).toEqual({
      file: 'my-interpreter',
      fileArguments: ['--flag', other.file, 'x'],
      options: { env },
    })
    expect(() => callOf('#!/usr/bin/env my-interpreter\n')).toThrow(
      `The file ${path.join(base, 'shebang', 'tool-4')} names my-interpreter in its shebang, and my-interpreter is not on the PATH.`
    )
  })

  it.runIf(isWindows)('should run a file with a shebang of bash or sh on Windows by the shell of Git', () => {
    const file = write('shebang/posix', '#!/bin/sh -e\n')
    const call = resolveRunTargetToExecaCall<Options>({ file }, ['x'], {})
    expect(call.file).toBe(findBashOfGitForWindows('sh', {}))
    expect(call.fileArguments.at(-2)).toBe(
      'set -- "$BEMOJE_RUN_ARG_1" "$BEMOJE_RUN_ARG_2" "$BEMOJE_RUN_ARG_3"; unset BEMOJE_RUN_ARG_1 BEMOJE_RUN_ARG_2 BEMOJE_RUN_ARG_3\nexec "$BASH" "$@"'
    )
    expect(call.options.env).toEqual({ BEMOJE_RUN_ARG_1: '-e', BEMOJE_RUN_ARG_2: file, BEMOJE_RUN_ARG_3: 'x' })
  })

  it('should throw for a file with no shebang that the system does not start itself', () => {
    const notes = write('notes.txt', 'hello')
    const callOf = (file: string, options: Options = {}) => resolveRunTargetToExecaCall({ file }, [], options).file
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    expect(() => callOf(notes)).toThrow(
      `The file ${notes} is not a program that Windows starts: it has no shebang, and its extension is not one of PATHEXT.`
    )
    expect(() => callOf(write('plain', 'hello'))).toThrow('its extension is not one of PATHEXT.')
    // By the PATHEXT of the child's environment, or else cmd.exe's own
    expect(callOf(notes, { env: { PATHEXT: '.COM;.TXT' } })).toBe(notes)
    const exe = write('tool.exe', 'MZ')
    expect(callOf(exe, { env: {}, extendEnv: false })).toBe(exe)
    vi.mocked(platform.isWindows).mockReturnValue(false)
    const program = write('program', 'hello')
    fs.chmodSync(program, 0o755)
    expect(callOf(program)).toBe(program)
    vi.spyOn(fs, 'accessSync').mockImplementation(() => {
      throw new Error('EACCES')
    })
    expect(() => callOf(notes)).toThrow(
      `The file ${notes} is not a program that the system starts: it has no shebang, and no exec bit.`
    )
  })

  it('should run the bin of an installed package as a file: a node script by node, a native one itself', () => {
    const cwd = path.join(base, 'bins')
    const bin = (name: string) => path.join(cwd, 'node_modules', name)
    expect(resolveRunTargetToExecaCall({ bin: 'js-bin' }, ['x'], { cwd })).toEqual({
      file: path.join(bin('js-bin'), 'cli.js'),
      fileArguments: ['x'],
      options: { cwd, node: true, nodeOptions: [], ipc: false },
    })
    // With the arguments of its shebang
    expect(resolveRunTargetToExecaCall({ bin: 'sb', of: 'shebang-bin' }, [], { cwd }).options).toMatchObject({
      node: true,
      nodeOptions: ['--no-warnings'],
    })
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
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

  it('should start a package manager with its own arguments, by corepack where corepack started this', () => {
    const options = { cwd: path.join(base, 'npm') }
    expect(resolveRunTargetToExecaCall({ packageManager: 'yarn' }, ['install', '--immutable'], options)).toEqual({
      file: 'yarn',
      fileArguments: ['install', '--immutable'],
      options,
    })
    vi.stubEnv('COREPACK_ROOT', '/corepack')
    expect(resolveRunTargetToExecaCall({ packageManager: 'pnpm' }, ['install'], {})).toEqual({
      file: process.execPath,
      fileArguments: [path.join('/corepack', 'dist', 'pnpm.js'), 'install'],
      options: {},
    })
  })

  it('should run JavaScript code by node, with what follows -- as its arguments', () => {
    expect(resolveRunTargetToExecaCall({ node: 'code' }, ['--x'], {})).toEqual({
      file: '-e',
      fileArguments: ['code', '--', '--x'],
      options: { node: true, nodeOptions: [], ipc: false },
    })
  })

  it('should give a node child an IPC channel only when the caller asks for one, also by what needs it', () => {
    const ipc = (options: Options) =>
      (resolveRunTargetToExecaCall({ node: '' }, [], options).options as Options).ipc
    expect([
      ipc({}),
      ipc({ ipc: true }),
      ipc({ ipcInput: 1 }),
      ipc({ gracefulCancel: true }),
      ipc({ gracefulCancel: false }),
    ]).toEqual([false, true, true, true, false])
  })

  it('should run bash and sh code strict, with args as its positional parameters', () => {
    vi.spyOn(platform, 'isWindows').mockReturnValue(false)
    expect(resolveRunTargetToExecaCall({ bash: 'echo "$1"' }, ['a b'], {})).toEqual({
      file: 'bash',
      fileArguments: ['-e', '-o', 'pipefail', '-c', 'echo "$1"', 'bash', 'a b'],
      options: {},
    })
    expect(resolveRunTargetToExecaCall({ sh: 'echo' }, [], {}).fileArguments).toEqual(['-e', '-c', 'echo', 'sh'])
    expect(resolveRunTargetToExecaCall({ file: write('d.sh') }, ['x'], {})).toEqual({
      file: 'bash',
      fileArguments: [path.join(base, 'd.sh'), 'x'],
      options: {},
    })
  })

  it.runIf(isWindows)(
    'should run bash and sh code on Windows by the bash of Git, with args by the environment',
    () => {
      expect(resolveRunTargetToExecaCall({ bash: 'echo "$1"' }, ['a b', "'"], { env: { KEPT: '1' } })).toEqual({
        file: findBashOfGitForWindows('bash', {}),
        fileArguments: [
          '-e',
          '-o',
          'pipefail',
          '-c',
          'set -- "$BEMOJE_RUN_ARG_1" "$BEMOJE_RUN_ARG_2"; unset BEMOJE_RUN_ARG_1 BEMOJE_RUN_ARG_2\necho "$1"',
          'bash',
        ],
        options: { env: { KEPT: '1', BEMOJE_RUN_ARG_1: 'a b', BEMOJE_RUN_ARG_2: "'" } },
        orphansWhatItStarts: true,
      })
      const file = write('e.sh')
      const call = resolveRunTargetToExecaCall({ file }, [], {})
      expect(call.fileArguments).toEqual([
        '-c',
        'set -- "$BEMOJE_RUN_ARG_1"; unset BEMOJE_RUN_ARG_1\nexec "$BASH" "$@"',
        'bash',
      ])
      // msys starts a program by a process that exits at once
      expect(call.orphansWhatItStarts).toBe(true)
      // Without args no unset, but still a space: msys expands braces of a word node leaves unquoted
      expect(resolveRunTargetToExecaCall({ sh: 'echo${HOME:0:1}' }, [], {}).fileArguments).toEqual([
        '-e',
        '-c',
        'set --\necho${HOME:0:1}',
        'sh',
      ])
    }
  )

  it('should run PowerShell 7 code encoded, without profile and CLIXML, non-interactive unless it reads the terminal', () => {
    const pwsh = findProgramOnPathOfChild('pwsh', {})
    if (!pwsh) {
      expect(() => resolveRunTargetToExecaCall({ pwsh: '1' }, [], {})).toThrow(
        'PowerShell 7 (pwsh) is not on the PATH'
      )
      return
    }
    const { file, fileArguments } = resolveRunTargetToExecaCall({ pwsh: '1' }, [], {})
    expect([file, ...fileArguments.slice(0, -1)]).toEqual([
      pwsh,
      '-NoProfile',
      '-NonInteractive',
      '-OutputFormat',
      'Text',
      '-EncodedCommand',
    ])
    expect(resolveRunTargetToExecaCall({ pwsh: '1' }, [], { stdin: 'inherit' }).fileArguments).not.toContain(
      '-NonInteractive'
    )
    expect(() => resolveRunTargetToExecaCall({ pwsh: '1' }, [], { env: { PATH: '' }, extendEnv: false })).toThrow(
      'PowerShell 7 (pwsh) is not on the PATH: install it, https://aka.ms/install-powershell.'
    )
  })

  it('should run cmd code on Windows only, by an outer cmd.exe that sets UTF-8 in a console of the child own', () => {
    vi.stubEnv('ComSpec', 'C:\\Windows\\system32\\cmd.exe')
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    expect(resolveRunTargetToExecaCall({ cmd: 'echo %OS%' }, [], {})).toEqual({
      file: 'C:\\Windows\\system32\\cmd.exe',
      fileArguments: [
        '/d',
        '/v:on',
        '/s',
        '/c',
        '"chcp 65001>nul & "C:\\Windows\\system32\\cmd.exe" /d /v:off /s /c "!BEMOJE_RUN_CMD!""',
      ],
      options: { windowsVerbatimArguments: true, env: { BEMOJE_RUN_CMD: 'echo %OS%' } },
    })
    // Not in the console of this process: chcp would change the terminal's
    for (const shares of [{ stdout: 'inherit' }, { stdio: ['ignore', 'pipe', 'pipe', 3] }] as const) {
      expect(resolveRunTargetToExecaCall({ cmd: 'echo' }, [], shares).fileArguments.at(-1)).toBe(
        '""C:\\Windows\\system32\\cmd.exe" /d /v:off /s /c "!BEMOJE_RUN_CMD!""'
      )
    }
    vi.stubEnv('ComSpec', undefined)
    expect(resolveRunTargetToExecaCall({ cmd: 'echo' }, [], {}).file).toBe('cmd.exe')
    expect(() => resolveRunTargetToExecaCall({ cmd: 'echo' }, ['x'], {})).toThrow(
      new TypeError('A cmd target takes no args: put them in its code, or run a .cmd file as a `file` target.')
    )
    expect(() => resolveRunTargetToExecaCall({ cmd: `echo ${'x'.repeat(8200)}` }, [], {})).toThrow(
      'The cmd code is 8205 characters long: cmd.exe runs a command line of 8191 at most.'
    )
    vi.mocked(platform.isWindows).mockReturnValue(false)
    expect(() => resolveRunTargetToExecaCall({ cmd: 'echo' }, [], {})).toThrow('cmd code runs on Windows only.')
  })
})
