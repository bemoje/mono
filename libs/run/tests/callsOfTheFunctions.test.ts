import type { Options } from 'execa'
import type { RunFileOptions } from '../src/types/RunFileOptions'
import type { RunFileSyncOptions } from '../src/types/RunFileSyncOptions'
import type { RunNodeCommandOptions } from '../src/types/RunNodeCommandOptions'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { createRequire } from 'node:module'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findBashOfGitForWindows } from '../src/internal/findBashOfGitForWindows'
import { findProgramOnPathOfChild } from '../src/internal/findProgramOnPathOfChild'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { platform } from '../src/internal/platform'
import { runBashCommand } from '../src/runBashCommand'
import { runBashCommandSync } from '../src/runBashCommandSync'
import { runCmdCommand } from '../src/runCmdCommand'
import { runCmdCommandSync } from '../src/runCmdCommandSync'
import { runDlx } from '../src/runDlx'
import { runDlxSync } from '../src/runDlxSync'
import { runFile } from '../src/runFile'
import { runFileSync } from '../src/runFileSync'
import { runNodeCommand } from '../src/runNodeCommand'
import { runNodeCommandSync } from '../src/runNodeCommandSync'
import { runNpm } from '../src/runNpm'
import { runNpmBin } from '../src/runNpmBin'
import { runNpmBinSync } from '../src/runNpmBinSync'
import { runNpmSync } from '../src/runNpmSync'
import { runPkgScript } from '../src/runPkgScript'
import { runPkgScriptSync } from '../src/runPkgScriptSync'
import { runPnpm } from '../src/runPnpm'
import { runPnpmSync } from '../src/runPnpmSync'
import { runProgram } from '../src/runProgram'
import { runProgramSync } from '../src/runProgramSync'
import { runPwshCommand } from '../src/runPwshCommand'
import { runPwshCommandSync } from '../src/runPwshCommandSync'
import { runSelf } from '../src/runSelf'
import { runSelfSync } from '../src/runSelfSync'
import { runShCommand } from '../src/runShCommand'
import { runShCommandSync } from '../src/runShCommandSync'
import { runYarn } from '../src/runYarn'
import { runYarnSync } from '../src/runYarnSync'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

// Each function gives the call it builds, not a child: the start that every function shares is what run.test.ts tests
vi.mock('../src/internal/startChildAsRunDoes', () => {
  return {
    startChildAsRunDoes: (options: object, callOf: (options: object) => unknown) => {
      return callOf(options)
    },
  }
})
vi.mock('../src/internal/startChildAsRunSyncDoes', () => {
  return {
    startChildAsRunSyncDoes: (options: object, callOf: (options: object) => unknown) => {
      return callOf(options)
    },
  }
})
type Call = { file: string; fileArguments: string[]; options: Options; orphansWhatItStarts?: boolean }
/** The call of a function, which its synchronous twin builds the same. */
const callOf = (start: () => unknown, startSync: () => unknown) => {
  const call = start() as Call
  expect(startSync()).toEqual(call)
  return call
}

// A directory of fixture repos, one for each package manager, installed packages with bins of each kind, and files
const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'calls-of-run-')))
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
const tsx = pathToFileURL(createRequire(import.meta.url).resolve('tsx')).href
const isWindows = process.platform === 'win32'

describe('the call that each function of run builds', () => {
  beforeEach(() => {
    return vi.stubEnv('COREPACK_ROOT', undefined)
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })
  afterAll(() => {
    return removeWhenFree(base)
  })

  it('should give a program as execa takes it, with the options as they are', () => {
    const options = { cwd: base, all: true }
    expect(
      callOf(
        () => {
          return runProgram('git', ['status'], options)
        },
        () => {
          return runProgramSync('git', ['status'], options)
        }
      )
    ).toEqual({ file: 'git', fileArguments: ['status'], options })
  })

  it('should run a file by its extension, from cwd', () => {
    const file = (name: string, options: RunFileOptions & RunFileSyncOptions = { cwd: base }) => {
      write(name)
      return callOf(
        () => {
          return runFile(name, ['x'], options)
        },
        () => {
          return runFileSync(name, ['x'], options)
        }
      )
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
    const ts = (name: string) => {
      const options = { nodeOptions: ['--no-warnings'] }
      return callOf(
        () => {
          return runFile(write(name), [], options)
        },
        () => {
          return runFileSync(path.join(base, name), [], options)
        }
      ).options.nodeOptions
    }
    expect(ts('b.ts')).toEqual(['--import', tsx, '--no-warnings'])
    expect(ts('b.cts')).toEqual(['--import', tsx, '--no-warnings'])
    expect(() => {
      return file('c.ts')
    }).toThrow(`A TypeScript file is run with tsx, which is not installed in ${base} or a directory above it.`)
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
      expect(() => {
        return file('a.ps1')
      }).toThrow('PowerShell 7 (pwsh) is not on the PATH')
    }
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    expect(file('a.cmd')).toEqual({ file: path.join(base, 'a.cmd'), fileArguments: ['x'], options: { cwd: base } })
    expect(() => {
      return runFile('missing.js', [], { cwd: base })
    }).toThrow(`The file ${path.join(base, 'missing.js')} is not found.`)
  })

  it('should run a file with a shebang by the interpreter it names, after the arguments the shebang gives it', () => {
    let count = 0
    const callOfShebang = (content: string, options: RunFileOptions & RunFileSyncOptions = { cwd: base }) => {
      const file = write(`shebang/tool-${count++}`, content)
      return {
        file,
        call: callOf(
          () => {
            return runFile(file, ['x'], options)
          },
          () => {
            return runFileSync(file, ['x'], options)
          }
        ),
      }
    }
    const node = callOfShebang('#!/usr/bin/env node\n')
    expect(node.call).toEqual({
      file: node.file,
      fileArguments: ['x'],
      options: { cwd: base, node: true, nodeOptions: [], ipc: false },
    })
    expect(callOfShebang('#!/usr/bin/env -S node --no-warnings\n').call.options.nodeOptions).toEqual([
      '--no-warnings',
    ])
    // Elsewhere by its name on the PATH, also bash and sh
    const env = { PATH: path.join(base, 'interpreters') }
    for (const name of ['bash', 'my-interpreter']) {
      fs.chmodSync(write(isWindows ? `interpreters/${name}.cmd` : `interpreters/${name}`), 0o755)
    }
    vi.spyOn(platform, 'isWindows').mockReturnValue(false)
    const bash = callOfShebang('#!/bin/bash -e\n', { env })
    expect(bash.call).toEqual({ file: 'bash', fileArguments: ['-e', bash.file, 'x'], options: { env } })
    const other = callOfShebang('#!/usr/bin/env -S my-interpreter --flag\n', { env })
    expect(other.call).toEqual({
      file: 'my-interpreter',
      fileArguments: ['--flag', other.file, 'x'],
      options: { env },
    })
    expect(() => {
      return callOfShebang('#!/usr/bin/env my-interpreter\n')
    }).toThrow(
      `The file ${path.join(base, 'shebang', 'tool-4')} names my-interpreter in its shebang, and my-interpreter is not on the PATH.`
    )
  })

  it.runIf(isWindows)('should run a file with a shebang of bash or sh on Windows by the shell of Git', () => {
    const file = write('shebang/posix', '#!/bin/sh -e\n')
    const call = callOf(
      () => {
        return runFile(file, ['x'])
      },
      () => {
        return runFileSync(file, ['x'])
      }
    )
    expect(call.file).toBe(findBashOfGitForWindows('sh', {}))
    expect(call.fileArguments.at(-2)).toBe(
      'set -- "$BEMOJE_RUN_ARG_1" "$BEMOJE_RUN_ARG_2" "$BEMOJE_RUN_ARG_3"; unset BEMOJE_RUN_ARG_1 BEMOJE_RUN_ARG_2 BEMOJE_RUN_ARG_3\nexec "$BASH" "$@"'
    )
    expect(call.options.env).toEqual({ BEMOJE_RUN_ARG_1: '-e', BEMOJE_RUN_ARG_2: file, BEMOJE_RUN_ARG_3: 'x' })
  })

  it('should throw for a file with no shebang that the system does not start itself', () => {
    const notes = write('notes.txt', 'hello')
    const fileOf = (file: string, options: RunFileOptions = {}) => {
      return (runFile(file, [], options) as unknown as Call).file
    }
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    expect(() => {
      return fileOf(notes)
    }).toThrow(
      `The file ${notes} is not a program that Windows starts: it has no shebang, and its extension is not one of PATHEXT.`
    )
    expect(() => {
      return fileOf(write('plain', 'hello'))
    }).toThrow('its extension is not one of PATHEXT.')
    // By the PATHEXT of the child's environment, or else cmd.exe's own
    expect(fileOf(notes, { env: { PATHEXT: '.COM;.TXT' } })).toBe(notes)
    const exe = write('tool.exe', 'MZ')
    expect(fileOf(exe, { env: {}, extendEnv: false })).toBe(exe)
    vi.mocked(platform.isWindows).mockReturnValue(false)
    const program = write('program', 'hello')
    fs.chmodSync(program, 0o755)
    expect(fileOf(program)).toBe(program)
    vi.spyOn(fs, 'accessSync').mockImplementation(() => {
      throw new Error('EACCES')
    })
    expect(() => {
      return fileOf(notes)
    }).toThrow(`The file ${notes} is not a program that the system starts: it has no shebang, and no exec bit.`)
  })

  it('should run the bin of an installed package as a file: a node script by node, a native one itself', () => {
    const cwd = path.join(base, 'bins')
    const bin = (name: string) => {
      return path.join(cwd, 'node_modules', name)
    }
    expect(
      callOf(
        () => {
          return runNpmBin('js-bin', ['x'], { cwd })
        },
        () => {
          return runNpmBinSync('js-bin', ['x'], { cwd })
        }
      )
    ).toEqual({
      file: path.join(bin('js-bin'), 'cli.js'),
      fileArguments: ['x'],
      options: { cwd, node: true, nodeOptions: [], ipc: false },
    })
    // With the arguments of its shebang, and `of`, which execa is not handed
    expect(
      callOf(
        () => {
          return runNpmBin('sb', [], { of: 'shebang-bin', cwd })
        },
        () => {
          return runNpmBinSync('sb', [], { of: 'shebang-bin', cwd })
        }
      ).options
    ).toEqual({ cwd, node: true, nodeOptions: ['--no-warnings'], ipc: false })
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    expect(runNpmBin('native-bin', ['x'], { cwd })).toEqual({
      file: path.join(bin('native-bin'), 'native.cmd'),
      fileArguments: ['x'],
      options: { cwd },
    })
    expect(() => {
      return runNpmBin('not-installed', [], { cwd })
    }).toThrow('is not installed in')
  })

  it('should run a script by the package manager of the repo that cwd is in', () => {
    const script = (manager: string, args: string[]) => {
      const options = { cwd: path.join(base, manager) }
      const { file, fileArguments } = callOf(
        () => {
          return runPkgScript('test', args, options)
        },
        () => {
          return runPkgScriptSync('test', args, options)
        }
      )
      return [file, ...fileArguments]
    }
    expect(script('yarn', ['--flag'])).toEqual(['yarn', 'run', 'test', '--flag'])
    expect(script('pnpm', ['--flag'])).toEqual(['pnpm', 'run', 'test', '--flag'])
    expect(script('npm', ['--flag'])).toEqual(['npm', 'run', 'test', '--', '--flag'])
    expect(script('npm', [])).toEqual(['npm', 'run', 'test'])
  })

  it('should fetch and run a package that is not installed by the package manager of the repo', () => {
    const dlx = (manager: string, packageSpec: string, bin?: string) => {
      const cwd = path.join(base, manager)
      const call = callOf(
        () => {
          return runDlx(packageSpec, ['.'], { cwd, ...(bin ? { bin } : {}) })
        },
        () => {
          return runDlxSync(packageSpec, ['.'], { cwd, ...(bin ? { bin } : {}) })
        }
      )
      // `bin` is the function's, not execa's
      expect(call.options).toEqual({ cwd })
      return [call.file, ...call.fileArguments]
    }
    expect(dlx('yarn', '@scope/cli@1')).toEqual(['yarn', 'dlx', '-q', '-p', '@scope/cli@1', 'cli', '.'])
    expect(dlx('pnpm', 'publint')).toEqual(['pnpm', '--package=publint', 'dlx', 'publint', '.'])
    expect(dlx('npm', '@arethetypeswrong/cli', 'attw')).toEqual([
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
    expect(
      callOf(
        () => {
          return runYarn(['install', '--immutable'], options)
        },
        () => {
          return runYarnSync(['install', '--immutable'], options)
        }
      )
    ).toEqual({ file: 'yarn', fileArguments: ['install', '--immutable'], options })
    expect(
      callOf(
        () => {
          return runNpm(['ci'])
        },
        () => {
          return runNpmSync(['ci'])
        }
      )
    ).toEqual({ file: 'npm', fileArguments: ['ci'], options: {} })
    vi.stubEnv('COREPACK_ROOT', '/corepack')
    expect(
      callOf(
        () => {
          return runPnpm(['install'])
        },
        () => {
          return runPnpmSync(['install'])
        }
      )
    ).toEqual({
      file: process.execPath,
      fileArguments: [path.join('/corepack', 'dist', 'pnpm.js'), 'install'],
      options: {},
    })
  })

  it('should run JavaScript code by node, with what follows -- as its arguments', () => {
    expect(
      callOf(
        () => {
          return runNodeCommand('code', ['--x'])
        },
        () => {
          return runNodeCommandSync('code', ['--x'])
        }
      )
    ).toEqual({
      file: '-e',
      fileArguments: ['code', '--', '--x'],
      options: { node: true, nodeOptions: [], ipc: false },
    })
  })

  it('should run the script of this process again by its node, with its flags', () => {
    expect(
      callOf(
        () => {
          return runSelf(['--x'])
        },
        () => {
          return runSelfSync(['--x'])
        }
      )
    ).toEqual({
      file: process.argv[1],
      fileArguments: ['--x'],
      options: { node: true, nodeOptions: process.execArgv, ipc: false },
    })
  })

  it('should not run this process again where it runs no script', () => {
    vi.spyOn(process, 'argv', 'get').mockReturnValue([process.execPath])
    expect(() => {
      return runSelf()
    }).toThrow('This process runs no script: there is nothing to start again.')
  })

  it('should give a node child an IPC channel only when the caller asks for one, also by what needs it', () => {
    const ipc = (options: RunNodeCommandOptions) => {
      return (runNodeCommand('', [], options) as unknown as Call).options.ipc
    }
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
    expect(
      callOf(
        () => {
          return runBashCommand('echo "$1"', ['a b'])
        },
        () => {
          return runBashCommandSync('echo "$1"', ['a b'])
        }
      )
    ).toEqual({
      file: 'bash',
      fileArguments: ['-e', '-o', 'pipefail', '-c', 'echo "$1"', 'bash', 'a b'],
      options: {},
    })
    expect(
      callOf(
        () => {
          return runShCommand('echo')
        },
        () => {
          return runShCommandSync('echo')
        }
      ).fileArguments
    ).toEqual(['-e', '-c', 'echo', 'sh'])
    expect(runFile(write('d.sh'), ['x'])).toEqual({
      file: 'bash',
      fileArguments: [path.join(base, 'd.sh'), 'x'],
      options: {},
    })
  })

  it.runIf(isWindows)(
    'should run bash and sh code on Windows by the bash of Git, with args by the environment',
    () => {
      expect(runBashCommand('echo "$1"', ['a b', "'"], { env: { KEPT: '1' } })).toEqual({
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
      const call = runFile(write('e.sh')) as unknown as Call
      expect(call.fileArguments).toEqual([
        '-c',
        'set -- "$BEMOJE_RUN_ARG_1"; unset BEMOJE_RUN_ARG_1\nexec "$BASH" "$@"',
        'bash',
      ])
      // msys starts a program by a process that exits at once
      expect(call.orphansWhatItStarts).toBe(true)
      // Without args no unset, but still a space: msys expands braces of a word node leaves unquoted
      expect((runShCommand('echo${HOME:0:1}') as unknown as Call).fileArguments).toEqual([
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
      expect(() => {
        return runPwshCommand('1')
      }).toThrow('PowerShell 7 (pwsh) is not on the PATH')
      return
    }
    const { file, fileArguments } = callOf(
      () => {
        return runPwshCommand('1')
      },
      () => {
        return runPwshCommandSync('1')
      }
    )
    expect([file, ...fileArguments.slice(0, -1)]).toEqual([
      pwsh,
      '-NoProfile',
      '-NonInteractive',
      '-OutputFormat',
      'Text',
      '-EncodedCommand',
    ])
    expect((runPwshCommand('1', [], { stdin: 'inherit' }) as unknown as Call).fileArguments).not.toContain(
      '-NonInteractive'
    )
    expect(() => {
      return runPwshCommand('1', [], { env: { PATH: '' }, extendEnv: false })
    }).toThrow('PowerShell 7 (pwsh) is not on the PATH: install it, https://aka.ms/install-powershell.')
  })

  it('should run cmd code on Windows only, by an outer cmd.exe that sets UTF-8 in a console of the child own', () => {
    vi.stubEnv('ComSpec', 'C:\\Windows\\system32\\cmd.exe')
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
    expect(
      callOf(
        () => {
          return runCmdCommand('echo %OS%')
        },
        () => {
          return runCmdCommandSync('echo %OS%')
        }
      )
    ).toEqual({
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
      expect((runCmdCommand('echo', shares) as unknown as Call).fileArguments.at(-1)).toBe(
        '""C:\\Windows\\system32\\cmd.exe" /d /v:off /s /c "!BEMOJE_RUN_CMD!""'
      )
    }
    vi.stubEnv('ComSpec', undefined)
    expect((runCmdCommand('echo') as unknown as Call).file).toBe('cmd.exe')
    expect(() => {
      return runCmdCommand(`echo ${'x'.repeat(8200)}`)
    }).toThrow('The cmd code is 8205 characters long: cmd.exe runs a command line of 8191 at most.')
    vi.mocked(platform.isWindows).mockReturnValue(false)
    expect(() => {
      return runCmdCommand('echo')
    }).toThrow('cmd code runs on Windows only.')
  })
})
