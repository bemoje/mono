import type { RunBashCommandOptions } from '../src/types/RunBashCommandOptions'
import type { RunCmdCommandSyncOptions } from '../src/types/RunCmdCommandSyncOptions'
import type { RunProgramOptions } from '../src/types/RunProgramOptions'
import type { RunProgramSyncOptions } from '../src/types/RunProgramSyncOptions'
import type { RunResult } from '../src/types/RunResult'
import type { RunSyncResult } from '../src/types/RunSyncResult'
import type { Writable } from 'node:stream'
import { describe } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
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
import { runPkgScript } from '../src/runPkgScript'
import { runPkgScriptSync } from '../src/runPkgScriptSync'
import { runPnpmSync } from '../src/runPnpmSync'
import { runProgram } from '../src/runProgram'
import { runProgramSync } from '../src/runProgramSync'
import { runPwshCommand } from '../src/runPwshCommand'
import { runPwshCommandSync } from '../src/runPwshCommandSync'
import { runShCommand } from '../src/runShCommand'
import { runShCommandSync } from '../src/runShCommandSync'
import { runYarn } from '../src/runYarn'
import { runYarnSync } from '../src/runYarnSync'

// Never called: the types are what is checked, by the typecheck
const typeOnly = (check: () => unknown) => {
  return expectTypeOf(check).toBeFunction()
}

describe('type inference of the functions of run', () => {
  it('should infer the result as execa does, from the options', () => {
    typeOnly(async () => {
      expectTypeOf((await runProgram('git', ['status'])).stdout).toEqualTypeOf<string>()
      expectTypeOf((await runProgram('git', [], { lines: true, ctrlC: 'both' })).stdout).toEqualTypeOf<string[]>()
      expectTypeOf((await runNodeCommand('code', [], { encoding: 'buffer' })).stdout).toEqualTypeOf<Uint8Array>()
      expectTypeOf((await runCmdCommand('dir', { lines: true })).stdout).toEqualTypeOf<string[]>()
      expectTypeOf((await runDlx('x', [], { bin: 'y', all: true })).all).toEqualTypeOf<string>()
      expectTypeOf(runProgramSync('git').stdout).toEqualTypeOf<string>()
      expectTypeOf(runProgramSync('git', [], { lines: true, ctrlC: 'child' }).stdout).toEqualTypeOf<string[]>()
      expectTypeOf(runNpmBinSync('x', [], { of: 'y', encoding: 'buffer' }).stdout).toEqualTypeOf<Uint8Array>()
      expectTypeOf(runCmdCommandSync('dir', { ctrlC: 'parent', lines: true }).stdout).toEqualTypeOf<string[]>()
      expectTypeOf(runYarnSync(['--version']).stdout).toEqualTypeOf<string>()
    })
  })

  it('should name the result of the options as RunResult and RunSyncResult, also for options of a generic', () => {
    typeOnly(async () => {
      const runX = async <O extends RunProgramOptions = {}>(o?: O): Promise<RunResult<O>> => {
        return await runProgram('x', [], o)
      }
      const runSyncX = <O extends RunProgramSyncOptions = {}>(o?: O): RunSyncResult<O> => {
        return runProgramSync('x', [], o)
      }
      const runBashX = async <O extends RunBashCommandOptions = {}>(o?: O): Promise<RunResult<O>> => {
        return await runBashCommand('x', [], o)
      }
      const runCmdSyncX = <O extends RunCmdCommandSyncOptions = {}>(o?: O): RunSyncResult<O> => {
        return runCmdCommandSync('x', o)
      }
      expectTypeOf((await runX()).stdout).toEqualTypeOf<string>()
      expectTypeOf((await runX({ lines: true })).stdout).toEqualTypeOf<string[]>()
      expectTypeOf(runSyncX({ encoding: 'buffer' }).stdout).toEqualTypeOf<Uint8Array>()
      expectTypeOf((await runBashX({ lines: true })).stdout).toEqualTypeOf<string[]>()
      expectTypeOf(runCmdSyncX({ ctrlC: 'parent', encoding: 'buffer' }).stdout).toEqualTypeOf<Uint8Array>()
      // @ts-expect-error A wrapper's options keep the rules of its function
      await runBashX({ shell: true })
      expectTypeOf<RunResult>().toHaveProperty('isCanceled')
      expectTypeOf<RunSyncResult>().toHaveProperty('exitCode')
    })
  })

  it('should type a callback in the options by them, in every function', () => {
    typeOnly(() => {
      return [
        runProgramSync('git', [], {
          verbose: (line) => {
            return void expectTypeOf(line).toEqualTypeOf<string>()
          },
        }),
        runPwshCommandSync('1', [], {
          verbose: (line) => {
            return void expectTypeOf(line).toEqualTypeOf<string>()
          },
        }),
        runPkgScript('x', [], {
          verbose: (line) => {
            return void expectTypeOf(line).toEqualTypeOf<string>()
          },
        }),
        runNpm([], {
          verbose: (line) => {
            return void expectTypeOf(line).toEqualTypeOf<string>()
          },
        }),
      ]
    })
  })

  it('should tell onLine the line and its stream, in every function', () => {
    typeOnly(() => {
      return [
        runProgram('git', [], {
          onLine: (line, stream) => {
            expectTypeOf(line).toEqualTypeOf<string>()
            expectTypeOf(stream).toEqualTypeOf<'stdout' | 'stderr'>()
          },
        }),
        runFile('x', [], {
          onLine: (line) => {
            return expectTypeOf(line).toEqualTypeOf<string>()
          },
        }),
        runCmdCommand('x', {
          onLine: (_, stream) => {
            return expectTypeOf(stream).toEqualTypeOf<'stdout' | 'stderr'>()
          },
        }),
      ]
    })
  })

  it('should give execa subprocess, with no stdin unless the caller says what the child reads', () => {
    typeOnly(() => {
      expectTypeOf(runProgram('git').stdin).toEqualTypeOf<null>()
      expectTypeOf(runProgram('git', [], { stdin: 'pipe' }).stdin).toEqualTypeOf<Writable>()
      expectTypeOf(runShCommand('x').stdin).toEqualTypeOf<null>()
      expectTypeOf(runProgram('git').kill).toBeFunction()
      expectTypeOf(runNodeCommand('code', [], { ipc: true }).sendMessage).toBeFunction()
    })
  })
})

describe('an option that the function makes wrong does not compile', () => {
  it('should take every option of execa for a program', () => {
    typeOnly(() => {
      return [
        runProgram('x', [], {
          node: true,
          shell: true,
          windowsVerbatimArguments: true,
          nodeOptions: [],
          ipc: true,
        }),
        runProgramSync('x', [], { node: true, shell: true, windowsVerbatimArguments: true, nodeOptions: [] }),
      ]
    })
  })

  it('should take no node where the function decides how its target starts', () => {
    typeOnly(() => {
      return [
        runFile('x', [], { shell: true, windowsVerbatimArguments: true, nodeOptions: [], ipc: true }),
        runNpmBin('x', [], { of: 'y', shell: true, nodePath: 'node' }),
        runFileSync('x', [], { shell: true, nodeOptions: [] }),
        runNpmBinSync('x', [], { of: 'y', windowsVerbatimArguments: true }),
        // @ts-expect-error node
        runFile('x', [], { node: true }),
        // @ts-expect-error node
        runNpmBin('x', [], { node: false }),
        // @ts-expect-error node
        runFileSync('x', [], { node: true }),
        // @ts-expect-error node
        runNpmBinSync('x', [], { node: true }),
        // @ts-expect-error node
        runPkgScriptSync('x', [], { node: true }),
        // @ts-expect-error node
        runNodeCommand('x', [], { node: true }),
      ]
    })
  })

  it('should take no shell and no windowsVerbatimArguments for code: its command line is built by run', () => {
    typeOnly(() => {
      return [
        runNodeCommand('x', [], { nodeOptions: [], ipc: true }),
        runNodeCommandSync('x', [], { nodePath: 'node' }),
        // @ts-expect-error shell
        runNodeCommand('x', [], { shell: true }),
        // @ts-expect-error windowsVerbatimArguments
        runNodeCommandSync('x', [], { windowsVerbatimArguments: true }),
        // @ts-expect-error shell
        runBashCommand('x', [], { shell: true }),
        // @ts-expect-error windowsVerbatimArguments
        runShCommand('x', [], { windowsVerbatimArguments: true }),
        // @ts-expect-error shell
        runPwshCommandSync('x', [], { shell: 'bash' }),
        // @ts-expect-error windowsVerbatimArguments
        runCmdCommand('x', { windowsVerbatimArguments: false }),
        // @ts-expect-error shell
        runCmdCommandSync('x', { shell: true }),
      ]
    })
  })

  it('should take no nodePath and no nodeOptions where execa starts no node', () => {
    typeOnly(() => {
      return [
        runBashCommand('x', [], { ipc: true, ipcInput: 'x', serialization: 'json' }),
        runPwshCommand('x', [], { gracefulCancel: true, cancelSignal: AbortSignal.abort() }),
        runPkgScript('x', [], { shell: true, windowsVerbatimArguments: true }),
        runYarn([], { shell: true }),
        runDlx('x', [], { bin: 'y', windowsVerbatimArguments: true }),
        // @ts-expect-error nodePath
        runBashCommand('x', [], { nodePath: 'node' }),
        // @ts-expect-error nodeOptions
        runShCommandSync('x', [], { nodeOptions: [] }),
        // @ts-expect-error nodeOptions
        runPwshCommand('x', [], { nodeOptions: [] }),
        // @ts-expect-error nodePath
        runCmdCommand('x', { nodePath: 'node' }),
        // @ts-expect-error nodeOptions
        runPkgScript('x', [], { nodeOptions: [] }),
        // @ts-expect-error nodePath
        runPnpmSync([], { nodePath: 'node' }),
        // @ts-expect-error nodeOptions
        runDlxSync('x', [], { nodeOptions: [] }),
      ]
    })
  })

  it('should take no IPC option where no channel reaches the child: cmd and a package manager', () => {
    typeOnly(() => {
      return [
        // @ts-expect-error ipc
        runCmdCommand('x', { ipc: true }),
        // @ts-expect-error ipcInput
        runPkgScript('x', [], { ipcInput: 'x' }),
        // @ts-expect-error serialization
        runNpm([], { serialization: 'json' }),
        // @ts-expect-error gracefulCancel
        runDlx('x', [], { gracefulCancel: true }),
      ]
    })
  })

  it('should take no args for cmd code', () => {
    typeOnly(() => {
      return [
        // @ts-expect-error args
        runCmdCommand('x', ['a']),
        // @ts-expect-error args
        runCmdCommandSync('x', ['a']),
      ]
    })
  })

  it("should take ctrlC: 'parent' synchronously only for cmd code, and no onLine", () => {
    typeOnly(() => {
      return [
        runCmdCommandSync('x', { ctrlC: 'parent' }),
        runNodeCommandSync('x', [], { ctrlC: 'both' }),
        // @ts-expect-error ctrlC: 'parent'
        runProgramSync('x', [], { ctrlC: 'parent' }),
        // @ts-expect-error ctrlC: 'parent'
        runBashCommandSync('x', [], { ctrlC: 'parent' }),
        // @ts-expect-error ctrlC: 'parent'
        runFileSync('x', [], { ctrlC: 'parent' }),
        // @ts-expect-error onLine
        runProgramSync('x', [], { onLine: () => {} }),
        // @ts-expect-error onLine
        runCmdCommandSync('x', { onLine: () => {} }),
      ]
    })
  })
})
