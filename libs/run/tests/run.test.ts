import { ExecaError } from '../src/ExecaError'
import type { ResultPromise } from 'execa'
import type { RunNodeCommandOptions } from '../src/types/RunNodeCommandOptions'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findProgramOnPathOfChild } from '../src/internal/findProgramOnPathOfChild'
import fs from 'node:fs'
import { getWindowsJobHelperOfThisProcess } from '../src/internal/getWindowsJobHelperOfThisProcess'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { runBashCommand } from '../src/runBashCommand'
import { runCmdCommand } from '../src/runCmdCommand'
import { runDlx } from '../src/runDlx'
import { runFile } from '../src/runFile'
import { runNodeCommand } from '../src/runNodeCommand'
import { runNpmBin } from '../src/runNpmBin'
import { runPkgScript } from '../src/runPkgScript'
import { runProgram } from '../src/runProgram'
import { runPwshCommand } from '../src/runPwshCommand'
import { runShCommand } from '../src/runShCommand'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const isWindows = process.platform === 'win32'
const hasPwsh = findProgramOnPathOfChild('pwsh', {}) !== undefined
/** The most that an event is waited for: only for one that never comes, as a busy machine starts a child in seconds. */
const EVENT_LIMIT_MS = 30_000
// Of the real clock, also in a test that holds the one of run (`holdClock`)
const { setTimeout: startRealTimer } = globalThis
const sleep = (ms: number) => {
  return new Promise((resolve) => {
    return startRealTimer(resolve, ms)
  })
}
/**
 * Lets the timeouts and delays of run and execa pass only by `vi.advanceTimersByTime`: none is over before the child is
 * up, and a run that settles without it did not wait for one. The clock of the children goes on.
 */
const holdClock = () => {
  return vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], fakeNodeBuiltins: true })
}
const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'run-')))
const write = (file: string, content: string, mode?: number) => {
  fs.mkdirSync(path.dirname(path.join(base, file)), { recursive: true })
  fs.writeFileSync(path.join(base, file), content, { mode })
  return path.join(base, file)
}
// The module of a function of run, for a script that a test writes to import
const moduleOf = (name: string) => {
  return JSON.stringify(new URL(`../src/${name}.ts`, import.meta.url).href)
}
// Each fixture writes what it got: its arguments, and the node flags it runs with
const report = 'console.log(JSON.stringify({ args: process.argv.slice(2), execArgv: process.execArgv }))'
const reported = (stdout: string) => {
  return JSON.parse(stdout.trim().split('\n').at(-1)!) as { args: string[]; execArgv: string[] }
}
// What no command line quoting may change
const HOSTILE = [
  'a b',
  '"',
  "'",
  '$HOME',
  '%PATH%',
  '`',
  '\\',
  'a\\"b',
  '&|<>^',
  '*',
  'æøå',
  '',
  '‘q’',
  'end\\',
] as const
const HOSTILE_WITH_LINE_BREAK = [...HOSTILE, 'line\nbreak'] as const
const splitByNul = (stdout: string) => {
  return stdout.split('\0').slice(0, -1)
}

// A process of a test proves it lives by touching a file of its own, its beat, at once and every 100 ms, until the file
// with `.stop` added is there: never by its id, which Windows gives to a new process within a second
fs.mkdirSync(path.join(base, 'beats'))
let beatCount = 0
const newBeats = (count: number) => {
  return Array.from({ length: count }, () => {
    return path.join(base, 'beats', String(beatCount++))
  })
}
/** Code that lives by the beat that `beat`, a JavaScript expression, names. */
const livesBy = (beat: string) => {
  return `{ const fs = require("fs"); const beat = ${beat}; const touch = () => fs.existsSync(beat + ".stop") ? process.exit() : fs.writeFileSync(beat, String(Date.now())); touch(); setInterval(touch, 100) }`
}
const isLiving = (beat: string) => {
  return fs.existsSync(beat) && Date.now() - fs.statSync(beat).mtimeMs < 1000
}
const stop = (beat: string) => {
  return fs.writeFileSync(`${beat}.stop`, '')
}
/** Whether it still touches its beat: waited for, as on a busy machine a beat may be late. */
const goesOnLiving = async (beat: string) => {
  const { mtimeMs } = fs.statSync(beat)
  for (const until = Date.now() + EVENT_LIMIT_MS; Date.now() < until; await sleep(50)) {
    if (fs.statSync(beat).mtimeMs !== mtimeMs) {
      return true
    }
  }
  return false
}
/** The beats of those that do not end, each then stopped. */
const waitUntilGone = async (beats: string[]) => {
  for (const until = Date.now() + EVENT_LIMIT_MS; beats.some(isLiving) && Date.now() < until;) {
    await sleep(100)
  }
  const living = beats.filter(isLiving)
  living.forEach(stop)
  return living
}
const waitsFor = (file: string) => {
  return `while (!process.getBuiltinModule("fs").existsSync(${JSON.stringify(file)})) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20)`
}
/** A child that lives by the first beat and starts a grandchild that lives by the second. */
const livesWithGrandchild = ([childBeat, grandchildBeat]: string[], detached = false) => {
  return `${livesBy(JSON.stringify(childBeat))}\n${startsGrandchild(grandchildBeat, detached)}`
}

/** A script that starts a node child that lives by `beat` and holds the output, and prints a line once it lives. */
function startsGrandchild(beat: string, detached = false) {
  return [
    'const cp = require("child_process")',
    `cp.spawn(process.execPath, ["-e", ${JSON.stringify(livesBy(JSON.stringify(beat)))}], { stdio: ["ignore", "inherit", "inherit"], detached: ${detached}, windowsHide: true })`,
    waitsFor(beat),
    'console.log("up")',
  ].join('\n')
}
/** The processes whose command line holds a marker: found without parent ids. */
const processesWhoseCommandLineHolds = async (marker: string) => {
  const query = `Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*${marker}*' -and $_.Name -ne 'powershell.exe' } | ForEach-Object { "$($_.ProcessId) $($_.Name)" }`
  const { stdout } = await runProgram('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', query])
  return stdout
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => {
      const [pid, name] = line.split(' ')
      return { pid: Number(pid), name }
    })
}
const hasGitBash = isWindows && findProgramOnPathOfChild('git', {}) !== undefined
// As the job helper found it: where an ancestor turned it off (Git Bash does), no Ctrl+C reaches a child on Windows
const jobHelper = isWindows ? getWindowsJobHelperOfThisProcess() : undefined
jobHelper?.waitWhileStarting(EVENT_LIMIT_MS)
const isCtrlCTaken = jobHelper?.canAsk() ?? true
// It shares a console with who started it, whose window, when it has one, is not visible
const TELLS_CONSOLE = `
$type = Add-Type -PassThru -Name Console -Namespace RunTest -MemberDefinition @'
[DllImport("kernel32.dll")] public static extern IntPtr GetConsoleWindow();
[DllImport("kernel32.dll")] public static extern uint GetConsoleProcessList(uint[] ids, uint count);
[DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr window);
'@
$isShared = $type::GetConsoleProcessList((New-Object 'uint32[]' 64), 64) -gt 1
[Console]::Out.WriteLine("shared $isShared visible $($type::IsWindowVisible($type::GetConsoleWindow()))")`
const SHARED_AND_HIDDEN = 'shared True visible False'
const COMMAND_THAT_TELLS_CONSOLE = [
  'powershell.exe',
  '-NoProfile',
  '-NonInteractive',
  '-EncodedCommand',
  Buffer.from(TELLS_CONSOLE, 'utf16le').toString('base64'),
] as const
const LINE_THAT_TELLS_CONSOLE = COMMAND_THAT_TELLS_CONSOLE.join(' ')
const hasExited = ({ nodeChildProcess }: Pick<ResultPromise, 'nodeChildProcess'>) => {
  return new Promise((resolve) => {
    return nodeChildProcess.once('exit', resolve)
  })
}
const isUp = (stdout: NodeJS.ReadableStream) => {
  return new Promise((resolve) => {
    return stdout.once('data', resolve)
  })
}

// Each test waits for several events, one after the other
describe('the functions of run, as they start a child', { timeout: 4 * EVENT_LIMIT_MS }, () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })
  afterAll(() => {
    return removeWhenFree(base)
  })

  describe('targets', () => {
    it('should start a program as execa does, and give execa result', async () => {
      const { stdout, exitCode } = await runProgram(process.execPath, [write('program.cjs', report), 'a b', '%x%'])
      expect(exitCode).toBe(0)
      expect(reported(stdout).args).toEqual(['a b', '%x%'])
    })

    it('should look for a program on the PATH only, never in cwd, whatever NoDefaultCurrentDirectoryInExePath is', async () => {
      const cwd = path.join(base, 'own-cwd')
      const name = 'own-tool-of-run'
      const program = (directory: string, says: string) => {
        return isWindows
          ? write(`${directory}/${name}.cmd`, `@echo ${says}\r\n`)
          : write(`${directory}/${name}`, `#!/bin/sh\necho ${says}\n`, 0o755)
      }
      program('own-cwd', 'cwd')
      program('own-path', 'path')
      const env = { PATH: `${path.join(base, 'own-path')}${path.delimiter}${process.env.PATH}` }
      // execa reads it, on Windows only
      for (const value of isWindows ? [undefined, '1'] : [undefined]) {
        vi.stubEnv('NoDefaultCurrentDirectoryInExePath', value)
        expect(() => {
          return runProgram(name, [], { cwd })
        }).toThrow(`The program ${name} is not found on the PATH.`)
        expect((await runProgram(name, [], { cwd, env })).stdout).toBe('path')
      }
    })

    it.runIf(!isWindows)(
      'should start the program found on the PATH, not the one of cwd that an empty directory of the PATH names to the system (not on Windows)',
      async () => {
        const name = 'own-tool-of-run-empty'
        write(`empty-cwd/${name}`, '#!/bin/sh\necho cwd\n', 0o755)
        write(`empty-path/${name}`, '#!/bin/sh\necho path\n', 0o755)
        const env = {
          PATH: `${process.env.PATH}${path.delimiter}${path.delimiter}${path.join(base, 'empty-path')}`,
        }
        expect((await runProgram(name, [], { cwd: path.join(base, 'empty-cwd'), env })).stdout).toBe('path')
      }
    )

    it('should run a file by its extension', async () => {
      const js = write('report.cjs', report)
      expect(reported((await runFile(js, ['x'])).stdout)).toEqual({ args: ['x'], execArgv: [] })
      const flagged = await runFile(js, [], { nodeOptions: ['--no-warnings'] })
      expect(reported(flagged.stdout).execArgv).toEqual(['--no-warnings'])
      const ts = write(
        'typed.ts',
        'const typed: string[] = process.argv.slice(2)\nconsole.log(JSON.stringify({ args: typed }))\n'
      )
      expect(reported((await runFile(ts, ['a b'])).stdout).args).toEqual(['a b'])
      const self = write(
        'self.mts',
        [
          `import { runSelf } from ${moduleOf('runSelf')}`,
          `if (process.argv[2] === 'child') { ${report} } else {`,
          '  console.log(JSON.stringify(process.execArgv))',
          "  console.log((await runSelf(['child', 'a b'])).stdout)",
          '}',
        ].join('\n')
      )
      const selfRun = await runFile(self)
      const execArgv = JSON.parse(selfRun.stdout.split('\n')[0]) as string[]
      expect(execArgv.length).toBeGreaterThan(0)
      expect(reported(selfRun.stdout)).toEqual({ args: ['child', 'a b'], execArgv })
      const sh = write('args.sh', 'printf "%s|" "$0" "$@"\n')
      expect((await runFile(sh, ['a b', "'"])).stdout).toBe(`${sh}|a b|'|`)
      if (isWindows) {
        const cmd = write('echo.cmd', '@echo off\r\necho %1\r\n')
        expect((await runFile(cmd, ['a & b'])).stdout).toBe('"a & b"')
      }
    })

    it('should run a file with a shebang by the interpreter it names, on every system and with no exec bit', async () => {
      const node = write('shebang/node-tool', `#!/usr/bin/env -S node --no-warnings\n${report}`)
      expect(reported((await runFile(node, ['a b'])).stdout)).toEqual({
        args: ['a b'],
        execArgv: ['--no-warnings'],
      })
      const sh = write('shebang/sh-tool', `#!/bin/sh\nfor a in "$@"; do printf '%s\\0' "$a"; done\n`)
      expect(splitByNul((await runFile(sh, HOSTILE_WITH_LINE_BREAK)).stdout)).toEqual(HOSTILE_WITH_LINE_BREAK)
      const bash = write('shebang/bash-tool', '#!/bin/bash -e\nfalse\necho not reached\n')
      const strict = await runFile(bash, [], { reject: false })
      expect([strict.exitCode, strict.stdout]).toEqual([1, ''])
      // Any other interpreter by its name on the PATH
      const script = write('shebang/interpreter.cjs', report)
      if (isWindows) {
        write('interpreters/my-interpreter.cmd', `@"${process.execPath}" "${script}" %*\r\n`)
      } else {
        write('interpreters/my-interpreter', `#!/bin/sh\nexec "${process.execPath}" "${script}" "$@"\n`, 0o755)
      }
      const other = write('shebang/other-tool', '#!/usr/bin/env my-interpreter --flag\n')
      const env = { PATH: `${path.join(base, 'interpreters')}${path.delimiter}${process.env.PATH}` }
      expect(reported((await runFile(other, ['a b'], { env })).stdout).args).toEqual(['--flag', other, 'a b'])
      expect(() => {
        return runFile(other)
      }).toThrow(`The file ${other} names my-interpreter in its shebang, and my-interpreter is not on the PATH.`)
    })

    it.runIf(hasPwsh)('should run a .ps1 file as it is', async () => {
      const ps1 = write('args.ps1', '$args -join "|"\n$ErrorActionPreference\n')
      expect((await runFile(ps1, ['a b', "'"])).stdout.split(/\r?\n/)).toEqual(["a b|'", 'Continue'])
    })

    it('should run the bin of an installed package: a node script by node, a native one itself', async () => {
      const cwd = path.join(base, 'bins')
      write('bins/node_modules/js-bin/package.json', '{ "bin": "cli.js" }')
      write('bins/node_modules/js-bin/cli.js', report)
      write('bins/node_modules/shebang-bin/package.json', '{ "bin": { "sb": "bin/cli" } }')
      write('bins/node_modules/shebang-bin/bin/cli', `#!/usr/bin/env -S node --no-warnings\n${report}`)
      const script = write('bins/native.cjs', report)
      if (isWindows) {
        write('bins/node_modules/native-bin/package.json', '{ "bin": "native.cmd" }')
        write('bins/node_modules/native-bin/native.cmd', `@"${process.execPath}" "${script}" %*\r\n`)
      } else {
        write('bins/node_modules/native-bin/package.json', '{ "bin": "native" }')
        write(
          'bins/node_modules/native-bin/native',
          `#!/bin/sh\nexec "${process.execPath}" "${script}" "$@"\n`,
          0o755
        )
      }
      const args = ['with space', 'with "quotes"', 'a&b|c', '50%']
      expect(reported((await runNpmBin('js-bin', args, { cwd })).stdout)).toEqual({ args, execArgv: [] })
      expect(reported((await runNpmBin('sb', args, { of: 'shebang-bin', cwd })).stdout)).toEqual({
        args,
        execArgv: ['--no-warnings'],
      })
      expect(reported((await runNpmBin('native-bin', args, { cwd })).stdout).args).toEqual(args)
    })

    it('should run a script, and a package that is not installed, by the package manager of the repo', async () => {
      const cwd = path.join(base, 'npm-repo')
      write('npm-repo/package-lock.json', '{}')
      write('npm-repo/report.cjs', report)
      write('npm-repo/package.json', JSON.stringify({ name: 'npm-repo', scripts: { report: 'node report.cjs' } }))
      write('local-tool/package.json', JSON.stringify({ name: 'local-tool', version: '1.0.0', bin: 'cli.js' }))
      write('local-tool/cli.js', `#!/usr/bin/env node\n${report}`)
      expect(reported((await runPkgScript('report', ['--flag'], { cwd })).stdout).args).toEqual(['--flag'])
      const dlx = await runDlx(path.join(base, 'local-tool'), ['a b'], { bin: 'local-tool', cwd })
      expect(reported(dlx.stdout).args).toEqual(['a b'])
    })
  })

  describe('code, with args that reach it as they are', () => {
    it('should run JavaScript code by node', async () => {
      const { stdout } = await runNodeCommand(
        'console.log(JSON.stringify(process.argv.slice(1)))',
        HOSTILE_WITH_LINE_BREAK
      )
      expect(JSON.parse(stdout)).toEqual(HOSTILE_WITH_LINE_BREAK)
    })

    it('should give a node child an IPC channel only when asked: a tool may take one to mean it is a worker', async () => {
      const hasSend = 'console.log(typeof process.send)'
      expect((await runNodeCommand(hasSend)).stdout).toBe('undefined')
      expect((await runNodeCommand(hasSend, [], { ipc: true })).stdout).toBe('function')
    })

    it('should let this process exit before a detached node child it unrefs', async () => {
      const [beat] = newBeats(1)
      const parent = write(
        'detached-parent.mts',
        [
          `import { runNodeCommand } from ${moduleOf('runNodeCommand')}`,
          `const daemon = runNodeCommand(${JSON.stringify(livesBy(JSON.stringify(beat)))}, [], { detached: true, stdio: 'ignore' })`,
          'daemon.nodeChildProcess.unref()',
          waitsFor(beat),
        ].join('\n')
      )
      await runFile(parent, [], { timeout: EVENT_LIMIT_MS })
      expect(await goesOnLiving(beat)).toBe(true)
      stop(beat)
    })

    it('should let this process exit before a child in the background, which writes the file of its output itself', async () => {
      const [beat] = newBeats(1)
      const log = path.join(base, 'background.log')
      const code = `console.log("out"); console.error("err"); ${livesBy(JSON.stringify(beat))}`
      const parent = write(
        'background-parent.mts',
        [
          `import { runNodeCommand } from ${moduleOf('runNodeCommand')}`,
          `const log = { file: ${JSON.stringify(log)} }`,
          `runNodeCommand(${JSON.stringify(code)}, [], { background: true, stdout: log, stderr: log })`,
          waitsFor(beat),
        ].join('\n')
      )
      await runFile(parent, [], { timeout: EVENT_LIMIT_MS })
      expect(await goesOnLiving(beat)).toBe(true)
      expect(fs.readFileSync(log, 'utf8').split(/\r?\n/).filter(Boolean).sort()).toEqual(['err', 'out'])
      stop(beat)
    })

    it.runIf(isWindows)(
      'should keep a child in the background on Windows hidden, with what it starts, also when this process is killed',
      async () => {
        const [beat] = newBeats(1)
        const log = path.join(base, 'background-cmd.log')
        const lives = write('background/lives.cjs', livesBy(JSON.stringify(beat)))
        const cmd = write(
          'background/with space.cmd',
          `@echo off\r\necho %1\r\n${LINE_THAT_TELLS_CONSOLE}\r\n"${process.execPath}" "${lives}"\r\n`
        )
        const parent = write(
          'background/parent.mts',
          [
            `import { runProgram } from ${moduleOf('runProgram')}`,
            `const log = { file: ${JSON.stringify(log)} }`,
            `runProgram(${JSON.stringify(cmd)}, ['a & b'], { background: true, stdout: log })`,
            'setInterval(() => {}, 1000)',
          ].join('\n')
        )
        // Only it is ended: its tree would be by run
        const running = runFile(parent, [], { killDescendants: false, reject: false, timeout: EVENT_LIMIT_MS })
        while (!isLiving(beat) && running.nodeChildProcess.exitCode === null) {
          await sleep(50)
        }
        running.kill('SIGKILL')
        await running
        // Time in which it would be ended with this process
        await sleep(1000)
        expect(await goesOnLiving(beat)).toBe(true)
        expect(fs.readFileSync(log, 'utf8').split(/\r?\n/).filter(Boolean)).toEqual(['"a & b"', SHARED_AND_HIDDEN])
        stop(beat)
      }
    )

    it.runIf(isWindows)(
      'should share the hidden console of a detached child on Windows with what it starts, whatever starts it',
      async () => {
        const options = { detached: true } as const
        const [program, ...args] = COMMAND_THAT_TELLS_CONSOLE
        const starts = `require("child_process").spawnSync(${JSON.stringify(program)}, ${JSON.stringify(args)}, { stdio: "inherit" })`
        const self = write(
          'detached-self.mts',
          [
            `import { runSelf } from ${moduleOf('runSelf')}`,
            `if (process.argv[2]) { process.getBuiltinModule('child_process').spawnSync(${JSON.stringify(program)}, ${JSON.stringify(args)}, { stdio: 'inherit' }) }`,
            `else { console.log((await runSelf(['child'], { detached: true })).stdout) }`,
          ].join('\n')
        )
        const runs = [
          runNodeCommand(starts, [], options),
          runFile(write('detached.cjs', starts), [], options),
          runCmdCommand(LINE_THAT_TELLS_CONSOLE, options),
          runFile(self),
          ...(hasGitBash ? [runBashCommand('"$@"; true', COMMAND_THAT_TELLS_CONSOLE, options)] : []),
          ...(hasPwsh ? [runPwshCommand(`& ${LINE_THAT_TELLS_CONSOLE}`, [], options)] : []),
        ]
        for (const { stdout } of await Promise.all(runs)) {
          expect(stdout.trim()).toBe(SHARED_AND_HIDDEN)
        }
      }
    )

    it('should give a detached child its arguments, input and environment, and tell its output and exit code', async () => {
      const tells =
        'process.stdin.on("data", (data) => console.log(JSON.stringify([process.argv.slice(1), String(data), process.env.NODE_OPTIONS, Object.keys(process.env).filter((name) => name.startsWith("BEMOJE_RUN_HELD")), process.cwd()]))).on("end", () => process.exit(7))'
      const env = { NODE_OPTIONS: '--no-warnings' }
      const { stdout, stderr, exitCode } = await runProgram(
        process.execPath,
        ['-e', tells, '--', ...HOSTILE_WITH_LINE_BREAK, '', '--', '-e'],
        { detached: true, input: 'in', env, cwd: base, reject: false }
      )
      expect(JSON.parse(stdout)).toEqual([
        [...HOSTILE_WITH_LINE_BREAK, '', '--', '-e'],
        'in',
        '--no-warnings',
        [],
        base,
      ])
      expect([stderr, exitCode]).toEqual(['', 7])
      if (isWindows) {
        const script = write('detached-report.cjs', report)
        const cmd = write('detached report.cmd', `@"${process.execPath}" "${script}" %*\r\n`)
        expect(reported((await runFile(cmd, HOSTILE, { detached: true })).stdout).args).toEqual(HOSTILE)
        const byCtrlC = await runCmdCommand('exit 3221225786', { detached: true, reject: false })
        expect(byCtrlC.exitCode).toBe(3_221_225_786)
      }
    })

    it('should end a detached child by its pid, as a later run would', async () => {
      const [beat] = newBeats(1)
      const daemon = runNodeCommand(livesBy(JSON.stringify(beat)), [], {
        detached: true,
        stdio: 'ignore',
        reject: false,
      })
      while (!isLiving(beat) && daemon.nodeChildProcess.exitCode === null) {
        await sleep(50)
      }
      process.kill(daemon.pid!)
      await daemon
      expect(await waitUntilGone([beat])).toEqual([])
    })

    it('should start no child in the background that would keep this process waiting for it', () => {
      const waits = /would keep this process waiting/
      expect(() => {
        return runNodeCommand('', [], { background: true, stdout: 'pipe' })
      }).toThrow(waits)
      expect(() => {
        return runNodeCommand('', [], { background: true, stdio: 'pipe' })
      }).toThrow(waits)
      expect(() => {
        return runNodeCommand('', [], { background: true, onLine: () => {} })
      }).toThrow(waits)
      expect(() => {
        return runNodeCommand('', [], { background: true, ipc: true })
      }).toThrow(waits)
    })

    it('should run bash and sh code, on Windows by the bash of Git, strict', async () => {
      const printArgs = `for a in "$@"; do printf '%s\\0' "$a"; done`
      expect(splitByNul((await runBashCommand(printArgs, HOSTILE_WITH_LINE_BREAK)).stdout)).toEqual(
        HOSTILE_WITH_LINE_BREAK
      )
      expect(splitByNul((await runShCommand(printArgs, HOSTILE_WITH_LINE_BREAK)).stdout)).toEqual(
        HOSTILE_WITH_LINE_BREAK
      )
      // The code itself, with each value in it as a literal of bash
      const literals = HOSTILE.map((value) => {
        return `'${value.replaceAll("'", "'\\''")}'`
      }).join(' ')
      expect(splitByNul((await runBashCommand(`printf '%s\\0' ${literals}`)).stdout)).toEqual(HOSTILE)
      expect((await runBashCommand('echo "æøå €"')).stdout).toBe('æøå €')
      // A failing line in the middle fails the run, also in a pipe for bash
      const failsInMiddle = await runBashCommand('echo one\nfalse | cat\necho two', [], { reject: false })
      expect([failsInMiddle.exitCode, failsInMiddle.stdout]).toEqual([1, 'one'])
      const shFailsInMiddle = await runShCommand('echo one\nfalse\necho two', [], { reject: false })
      expect([shFailsInMiddle.exitCode, shFailsInMiddle.stdout]).toEqual([1, 'one'])
      // Strict mode is the code's to turn off
      expect((await runBashCommand('set +e\nfalse\necho two')).stdout).toBe('two')
    })

    it.runIf(hasPwsh)('should run PowerShell 7 code strict, with output in UTF-8 and stderr as text', async () => {
      const printArgs = 'foreach ($a in $args) { [Console]::Out.Write($a + [char]0) }'
      const hostile = [...HOSTILE_WITH_LINE_BREAK, '‚‛x', "''", '$(whoami)', '@(1)']
      expect(splitByNul((await runPwshCommand(printArgs, hostile)).stdout)).toEqual(hostile)
      const native = isWindows ? 'cmd /c "echo æøå €"' : "sh -c 'echo æøå €'"
      expect((await runPwshCommand(`Write-Output 'æøå €'\n${native}`)).stdout.split(/\r?\n/)).toEqual([
        'æøå €',
        'æøå €',
      ])
      const cmdletFails = await runPwshCommand('Write-Output one\nGet-Item ./no-such-file\nWrite-Output two', [], {
        reject: false,
      })
      expect([cmdletFails.exitCode, cmdletFails.stdout]).toEqual([1, 'one'])
      expect(cmdletFails.stderr).toContain('no-such-file')
      expect(cmdletFails.stderr).not.toContain('CLIXML')
      const programFails = await runPwshCommand(
        `Write-Output one\n${isWindows ? 'cmd /c exit 3' : "sh -c 'exit 3'"}\nWrite-Output two`,
        [],
        { reject: false }
      )
      expect([programFails.exitCode, programFails.stdout]).toEqual([1, 'one'])
      expect(programFails.stderr).not.toContain('CLIXML')
      expect(
        (await runPwshCommand('Write-Progress -Activity a -Status b; exit 4', [], { reject: false })).stderr
      ).toBe('')
    })

    it.runIf(isWindows)('should run cmd code, with output in UTF-8', async () => {
      expect((await runCmdCommand('echo æøå € & echo "a & b" %OS% 100%')).stdout).toBe(
        'æøå € \r\n"a & b" Windows_NT 100%'
      )
      expect((await runCmdCommand('exit /b 3', { reject: false })).exitCode).toBe(3)
    })
  })

  describe('a cancelSignal aborted before the start', () => {
    const writesMarker = 'require("fs").writeFileSync(process.argv[1], "started")'

    it('should not start the child, and reject as execa does for a cancel', async () => {
      const marker = path.join(base, 'aborted-marker.txt')
      const reason = new Error('stop it')
      const subprocess = runNodeCommand(writesMarker, [marker], {
        cancelSignal: AbortSignal.abort(reason),
        all: true,
      })
      expect(subprocess.pid).toBeUndefined()
      const error = (await subprocess.catch((error: unknown) => {
        return error
      })) as ExecaError
      expect(error).toBeInstanceOf(ExecaError)
      expect(error).toMatchObject({ failed: true, isCanceled: true, isTerminated: false })
      expect(error.exitCode).toBeUndefined()
      expect(error.cause).toBe(reason)
      expect(error.shortMessage).toBe(`Command was canceled: ${error.escapedCommand}\nstop it`)
      expect([error.message, error.originalMessage, error.stdout, error.all]).toEqual([
        error.shortMessage,
        'stop it',
        '',
        '',
      ])
      expect('code' in error).toBe(false)
      expect(error.stack).toContain('Command was canceled')
      await sleep(500)
      expect(fs.existsSync(marker)).toBe(false)
    })

    it('should resolve with that error as execa does with reject: false, with its output as the options shape it', async () => {
      const result = await runProgram('git', ['--version'], {
        cancelSignal: AbortSignal.abort(),
        reject: false,
        lines: true,
      })
      expect(result).toBeInstanceOf(ExecaError)
      expect([result.isCanceled, result.stdout, result.originalMessage]).toEqual([
        true,
        [],
        'This operation was aborted',
      ])
      expect(result.escapedCommand).toContain('--version')
      const coded = Object.assign(new Error('x'), { code: 'E_STOP' })
      const withCode = await runProgram('git', [], { cancelSignal: AbortSignal.abort(coded), reject: false })
      const withText = await runProgram('git', [], { cancelSignal: AbortSignal.abort('enough'), reject: false })
      expect([withCode.code, withText.originalMessage]).toEqual(['E_STOP', 'enough'])
    })

    it('should still throw before the start for what is wrong with the call', () => {
      expect(() => {
        return runProgram('no-such-program-of-run', [], { cancelSignal: AbortSignal.abort() })
      }).toThrow('is not found on the PATH.')
    })
  })

  describe('failing before the start, never as a run that failed', () => {
    it('should throw for a program that is not there, also with reject: false', () => {
      expect(() => {
        return runProgram('no-such-program-of-run', [], { reject: false })
      }).toThrow('The program no-such-program-of-run is not found on the PATH.')
    })

    it('should throw for a file that is not a program, never open it by its association', () => {
      const notes = write('notes.txt', 'hello')
      expect(() => {
        return runFile(notes, [], { reject: false })
      }).toThrow(`The file ${notes} is not a program that`)
    })

    it.runIf(isWindows)('should throw for a command line that is too long for Windows or cmd.exe', () => {
      expect(() => {
        return runProgram(process.execPath, ['-e', '', 'x'.repeat(40_000)])
      }).toThrow('characters long: Windows starts a process with one of 32767 at most.')
      const cmd = write('long.cmd', '@echo off\r\n')
      expect(() => {
        return runFile(cmd, ['x'.repeat(9000)])
      }).toThrow('characters long: cmd.exe runs one of 8191 at most.')
      expect(() => {
        return runCmdCommand(`echo ${'x'.repeat(9000)}`)
      }).toThrow('cmd.exe runs a command line of 8191 at most.')
    })
  })

  describe('defaults that differ from execa', () => {
    it('should give the child nothing to read unless asked, and what is asked', async () => {
      const reads =
        'let read = ""; process.stdin.on("data", (d) => (read += d)).on("end", () => console.log(`end ${read}`))'
      expect((await runProgram(process.execPath, ['-e', reads])).stdout).toBe('end ')
      expect((await runProgram(process.execPath, ['-e', reads], { input: 'typed' })).stdout).toBe('end typed')
    })

    it('should keep this process from ending on Ctrl+C while a child that reads the terminal runs', async () => {
      const keep = vi.spyOn(process, 'on')
      const subprocess = runProgram(process.execPath, ['-e', ''], { stdin: 'inherit' })
      const kept = keep.mock.calls.find(([event]) => {
        return event === 'SIGINT'
      })![1]
      expect(process.listeners('SIGINT')).toContain(kept)
      // The run is over when the child has closed, which can come after the subprocess settled
      const closed = new Promise((resolve) => {
        return subprocess.nodeChildProcess.once('close', resolve)
      })
      await subprocess
      await closed
      expect(process.listeners('SIGINT')).not.toContain(kept)
    })

    it('should throw for a ctrlC that cannot be kept', () => {
      expect(() => {
        return runProgram(process.execPath, ['-e', ''], { ctrlC: 'parent', stdin: 'inherit' })
      }).toThrow("ctrlC: 'parent' cannot be kept")
    })
  })

  describe('onLine', () => {
    const writes = 'console.log("a\\r\\nb"); console.error("c"); process.stdout.write("d")'
    const told = () => {
      const lines: string[] = []
      return {
        lines,
        onLine: (line: string, stream: string) => {
          return lines.push(`${stream}: ${line}`)
        },
      }
    }

    it('should be told each line without its line break, and leave the result as without it', async () => {
      const { lines, onLine } = told()
      const result = await runNodeCommand(writes, [], { onLine, all: true, stripFinalNewline: false })
      expect(
        lines.filter((line) => {
          return line.startsWith('stdout')
        })
      ).toEqual(['stdout: a', 'stdout: b', 'stdout: d'])
      expect(
        lines.filter((line) => {
          return line.startsWith('stderr')
        })
      ).toEqual(['stderr: c'])
      const without = await runNodeCommand(writes, [], { all: true, stripFinalNewline: false })
      expect([result.stdout, result.stderr]).toEqual([without.stdout, without.stderr])
      // The two streams come in the order they are read: the same characters, whatever the order
      expect([...result.all].sort()).toEqual([...without.all].sort())
    })

    it('should be told each line as it comes', async () => {
      const controller = new AbortController()
      const result = await runNodeCommand('console.log("up"); setTimeout(() => {}, 60000)', [], {
        cancelSignal: controller.signal,
        onLine: () => {
          return controller.abort()
        },
        reject: false,
      })
      expect([result.isCanceled, result.stdout]).toEqual([true, 'up'])
    })

    it('should be told the lines before the transforms and values of stdout, stderr or stdio given', async () => {
      const upper = function* (line: unknown) {
        yield String(line).toUpperCase()
      }
      const first = told()
      const transformed = await runNodeCommand(writes, [], { onLine: first.onLine, stdout: [upper], lines: true })
      expect(transformed.stdout).toEqual(['A', 'B', 'D'])
      expect(first.lines).toContain('stdout: a')
      const second = told()
      const { stdout } = await runNodeCommand(writes, [], {
        onLine: second.onLine,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      expect(stdout).toBe('a\r\nb\nd')
      expect(second.lines).toContain('stderr: c')
      const third = told()
      await runNodeCommand(writes, [], { onLine: third.onLine, stdio: 'pipe' })
      expect(third.lines).toHaveLength(4)
    })

    it('should not be told a stream that is not piped, and throw when neither is', async () => {
      const { lines, onLine } = told()
      const result = await runNodeCommand(writes, [], { onLine, stderr: 'ignore' })
      expect([lines, result.stderr]).toEqual([['stdout: a', 'stdout: b', 'stdout: d'], undefined])
      expect(() => {
        return runNodeCommand(writes, [], { onLine, stdio: 'ignore' })
      }).toThrow('onLine is never told a line: neither stdout nor stderr is piped.')
      expect(() => {
        return runNodeCommand(writes, [], { onLine, stdout: 'ignore', stderr: ['inherit'] })
      }).toThrow('neither stdout nor stderr is piped')
    })

    it('should throw for an encoding in which execa gives a transform bytes, not lines', () => {
      expect(() => {
        return runNodeCommand(writes, [], { onLine: () => {}, encoding: 'buffer' })
      }).toThrow("onLine cannot be told lines with encoding: 'buffer': execa gives bytes, not lines.")
    })

    it('should not reach execa as an option', async () => {
      const options: object[] = []
      await runNodeCommand('', [], {
        onLine: () => {},
        verbose: (_line, { options: given }) => {
          return void options.push(given)
        },
      })
      expect(options.length).toBeGreaterThan(0)
      expect(
        options.filter((given) => {
          return 'onLine' in given
        })
      ).toEqual([])
    })
  })

  describe('Ctrl+C of the terminal, as a real one reaches a console on Windows and a process group elsewhere', () => {
    // A process in a hidden console of its own (elsewhere: a process group of its own) starts a child by run or
    // runSync, and another that sends Ctrl+C to that console (that group) once the child is up, and writes what came
    const SEND_TO_CONSOLE =
      'Add-Type -Namespace W -Name K -MemberDefinition \'[DllImport("kernel32.dll")] public static extern bool GenerateConsoleCtrlEvent(uint e, uint g); [DllImport("kernel32.dll")] public static extern bool SetConsoleCtrlHandler(System.IntPtr h, bool add);\'; [void][W.K]::SetConsoleCtrlHandler([System.IntPtr]::Zero, $true); [void][W.K]::GenerateConsoleCtrlEvent(0, 0); Start-Sleep -Milliseconds 300'
    const sendsCtrlC = [
      'const [log, group] = process.argv.slice(1)',
      'while (!require("fs").existsSync(log)) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20)',
      isWindows
        ? `require("child_process").spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", ${JSON.stringify(SEND_TO_CONSOLE)}], { stdio: "inherit", windowsHide: true })`
        : 'process.kill(-Number(group), "SIGINT")',
    ].join('\n')
    const child = [
      livesBy('process.argv[1] + ".beat"'),
      'const fs = require("fs")',
      'process.on("SIGINT", () => { fs.appendFileSync(process.argv[1], "child got Ctrl+C\\n"); process.exit(0) })',
      'fs.appendFileSync(process.argv[1], "child up\\n")',
      'setTimeout(() => process.exit(), 30000)',
    ].join('\n')
    const harness = write(
      'ctrl-c/harness.mts',
      [
        `import { runNodeCommand } from ${moduleOf('runNodeCommand')}`,
        `import { runNodeCommandSync } from ${moduleOf('runNodeCommandSync')}`,
        `import cp from 'node:child_process'`,
        `import fs from 'node:fs'`,
        `const [log, by, ctrlC, stream, seen, waitMs] = process.argv.slice(2)`,
        `if (seen === 'child') process.on('SIGINT', () => {})`,
        `const options = { reject: false, ...(stream === 'none' ? {} : { [stream]: 'inherit' }), ...(ctrlC === 'default' ? {} : { ctrlC }) }`,
        `const sender = cp.spawn(process.execPath, ['-e', ${JSON.stringify(sendsCtrlC)}, log, String(process.pid)], { stdio: 'inherit', windowsHide: true })`,
        `const sent = new Promise((resolve) => sender.once('exit', resolve))`,
        `if (by === 'runSync') runNodeCommandSync(${JSON.stringify(child)}, [log], options)`,
        `else runNodeCommand(${JSON.stringify(child)}, [log], options)`,
        `await sent`,
        `const isSeen = () => seen === 'child' && fs.readFileSync(log, 'utf8').includes('child got Ctrl+C')`,
        `for (const until = Date.now() + Number(waitMs); Date.now() < until && !isSeen();) await new Promise((resolve) => setTimeout(resolve, 50))`,
        `fs.appendFileSync(log, 'parent survived\\n')`,
        `process.exit(0)`,
      ].join('\n')
    )
    type Receiver = 'child' | 'parent'
    /**
     * The child and the parent are each seen in a run of its own: a parent that ends on it ends the child, which may not
     * have written yet that it came. The one that is to get it is waited for, the other has the time in which it would.
     */
    const expectCtrlCToReach = async (
      receivers: Receiver[],
      by: 'run' | 'runSync',
      ctrlC: string,
      stream = 'none'
    ) => {
      const runs = (['child', 'parent'] as const).map(async (seen) => {
        const log = path.join(base, 'ctrl-c', `${by}-${ctrlC}-${stream}-${seen}.log`)
        const waitMs = receivers.includes(seen) ? EVENT_LIMIT_MS : 1500
        await runFile(harness, [log, by, ctrlC, stream, seen, String(waitMs)], {
          reject: false,
          timeout: 2 * EVENT_LIMIT_MS,
          detached: !isWindows,
        })
        const lines = fs.readFileSync(log, 'utf8').trim().split('\n')
        const hasCome = seen === 'child' ? lines.includes('child got Ctrl+C') : !lines.includes('parent survived')
        return { beat: `${log}.beat`, reached: hasCome ? [seen] : [] }
      })
      const [child, parent] = await Promise.all(runs)
      expect([by, ctrlC, stream, ...child.reached, ...parent.reached]).toEqual([by, ctrlC, stream, ...receivers])
      // Where this process ended on it, its exit ended the child
      expect(await waitUntilGone([child.beat, parent.beat])).toEqual([])
    }

    it.runIf(isCtrlCTaken)(
      'should give it to the child only, to both, or to this process only (where Ctrl+C is not ignored)',
      async () => {
        await Promise.all([
          expectCtrlCToReach(['child'], 'run', 'child', 'stdin'),
          expectCtrlCToReach(['child', 'parent'], 'run', 'default', 'stdout'),
          expectCtrlCToReach(['parent'], 'run', 'parent'),
        ])
      }
    )

    it.runIf(isCtrlCTaken)(
      'should give it to a child that does not touch the terminal only when asked, the same on every system (where Ctrl+C is not ignored)',
      async () => {
        await Promise.all([
          expectCtrlCToReach(['child'], 'run', 'child'),
          expectCtrlCToReach(['child', 'parent'], 'run', 'both'),
          expectCtrlCToReach(['parent'], 'run', 'default'),
        ])
      }
    )

    it.runIf(isCtrlCTaken)(
      'should give it by a synchronous run to both by default, and to the child only when asked, the same on every system (where Ctrl+C is not ignored)',
      async () => {
        await Promise.all([
          expectCtrlCToReach(['child', 'parent'], 'runSync', 'default'),
          expectCtrlCToReach(['child'], 'runSync', 'child'),
        ])
      }
    )

    it.runIf(isWindows)(
      'should open no window on Windows for a child put in the console, also where this process has none',
      async () => {
        // A process in a hidden console, and one that it starts with none, each with a child of run and one of runSync
        const [program, ...args] = COMMAND_THAT_TELLS_CONSOLE
        const call = `${JSON.stringify(program)}, ${JSON.stringify(args)}`
        const parent = write(
          'ctrl-c/windows.mts',
          [
            `import { runProgram } from ${moduleOf('runProgram')}`,
            `import { runProgramSync } from ${moduleOf('runProgramSync')}`,
            `import cp from 'node:child_process'`,
            `const { stdout } = await runProgram(${call}, { ctrlC: 'both' })`,
            `console.log([stdout, runProgramSync(${call}).stdout].join('\\n'))`,
            `if (!process.argv[2]) cp.spawnSync(process.execPath, [...process.execArgv, process.argv[1], 'no console'], { detached: true, stdio: 'inherit' })`,
          ].join('\n')
        )
        const { stdout } = await runFile(parent)
        const own = 'shared False visible False'
        expect(stdout.split(/\r?\n/)).toEqual([SHARED_AND_HIDDEN, SHARED_AND_HIDDEN, own, own])
      }
    )
  })

  describe('ending every process the child started', () => {
    it.runIf(hasGitBash).each([
      ['', 0],
      [', also when the thread was busy right after the start', 300],
    ])(
      'should end on Windows what Git Bash started, whose parent is gone, when the run times out%s',
      async (_when, busyMs) => {
        // msys starts a program by a process that exits: the program's parent id names a process that is gone
        // Each sleeps for longer than the test may take
        const marker = `3600.${process.pid}${Date.now() % 10_000}`
        const countSleeps = async () => {
          return (await processesWhoseCommandLineHolds(marker)).filter(({ name }) => {
            return name === 'sleep.exe'
          }).length
        }
        holdClock()
        try {
          // The job helper is sent its command in the same tick, just before that of the run
          const before = runProgram(process.execPath, ['-e', ''])
          const running = runBashCommand(`sleep ${marker} & sleep ${marker}1 & wait`, [], {
            timeout: 1000,
            reject: false,
          })
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, busyMs)
          await before
          while (running.nodeChildProcess.exitCode === null && (await countSleeps()) < 2) {
            await sleep(50)
          }
          vi.advanceTimersByTime(1000)
          // Ended at once, not after `forceKillAfterDelay`: msys ignores Ctrl+C of a console that is not its terminal
          // A process that is left holds the output, so that the run would not settle
          expect(await Promise.race([running, sleep(EVENT_LIMIT_MS)])).toMatchObject({ timedOut: true })
          expect(await processesWhoseCommandLineHolds(marker)).toEqual([])
        } finally {
          ;(await processesWhoseCommandLineHolds(marker)).forEach(({ pid }) => {
            return process.kill(pid)
          })
        }
      }
    )

    it('should end them when the child is canceled', async () => {
      const controller = new AbortController()
      const beats = newBeats(2)
      const subprocess = runProgram(process.execPath, ['-e', livesWithGrandchild(beats)], {
        cancelSignal: controller.signal,
        reject: false,
      })
      await isUp(subprocess.stdout)
      controller.abort()
      expect((await subprocess).isCanceled).toBe(true)
      expect(await waitUntilGone(beats)).toEqual([])
    })

    it('should end at the timeout a detached process that the child started while it runs', async () => {
      const beats = newBeats(2)
      holdClock()
      const subprocess = runProgram(process.execPath, ['-e', livesWithGrandchild(beats, true)], {
        timeout: 1000,
        reject: false,
      })
      await isUp(subprocess.stdout)
      vi.advanceTimersByTime(1000)
      // By the timeout, not after `forceKillAfterDelay`
      expect((await subprocess).timedOut).toBe(true)
      expect(await waitUntilGone(beats)).toEqual([])
    })

    it.runIf(!isWindows)(
      'should end with a child that shares Ctrl+C (ctrlC: both) the processes in its group (not on Windows)',
      async () => {
        const beats = newBeats(2)
        holdClock()
        const subprocess = runProgram(process.execPath, ['-e', livesWithGrandchild(beats)], {
          ctrlC: 'both',
          timeout: 1000,
          reject: false,
        })
        await isUp(subprocess.stdout)
        vi.advanceTimersByTime(1000)
        expect((await subprocess).timedOut).toBe(true)
        expect(await waitUntilGone(beats)).toEqual([])
      }
    )

    it('should end them hidden on Windows also when the caller sets killDescendants: true, and not with false', async () => {
      // A detached grandchild: on Windows not in the job that ends what node started when the child ends, elsewhere
      // not in the process group of the child
      const beatsWithTrue = newBeats(2)
      holdClock()
      const withTrue = runProgram(process.execPath, ['-e', livesWithGrandchild(beatsWithTrue, true)], {
        killDescendants: true,
        timeout: 1000,
        reject: false,
      })
      await isUp(withTrue.stdout)
      vi.advanceTimersByTime(1000)
      await withTrue
      expect(await waitUntilGone(beatsWithTrue)).toEqual([])
      const [childBeat, grandchildBeat] = newBeats(2)
      const withFalse = runProgram(
        process.execPath,
        ['-e', livesWithGrandchild([childBeat, grandchildBeat], true)],
        {
          killDescendants: false,
          timeout: 1000,
          reject: false,
        }
      )
      await isUp(withFalse.stdout)
      vi.advanceTimersByTime(1000)
      await hasExited(withFalse)
      expect(await waitUntilGone([childBeat])).toEqual([])
      expect(await goesOnLiving(grandchildBeat)).toBe(true)
      stop(grandchildBeat)
      await withFalse
    })

    it('should leave running what a run that settles by itself started', async () => {
      const [beat] = newBeats(1)
      const startsDaemon = [
        'const cp = require("child_process")',
        `const daemon = cp.spawn(process.execPath, ["-e", ${JSON.stringify(livesBy(JSON.stringify(beat)))}], { stdio: "ignore", detached: true, windowsHide: true })`,
        'daemon.unref()',
        waitsFor(beat),
      ].join('\n')
      const controller = new AbortController()
      await runProgram(process.execPath, ['-e', startsDaemon], { cancelSignal: controller.signal })
      controller.abort()
      // Time in which it would be ended
      await sleep(1000)
      expect(await goesOnLiving(beat)).toBe(true)
      stop(beat)
    })

    it('should end what a run inside the child started, also when the child is ended without a chance to end it', async () => {
      const beats = newBeats(2)
      const nested = write(
        'nested.mts',
        [
          `import { runProgram } from ${moduleOf('runProgram')}`,
          `const inner = runProgram(process.execPath, ['-e', ${JSON.stringify(livesWithGrandchild(beats, true))}], { extendEnv: false })`,
          'inner.stdout.once("data", (data) => console.log(String(data).trim()))',
          'await inner',
        ].join('\n')
      )
      const outer = runFile(nested, [], { reject: false })
      await isUp(outer.stdout)
      outer.kill('SIGKILL')
      expect((await outer).isTerminated).toBe(true)
      expect(await waitUntilGone(beats)).toEqual([])
    })

    it('should end what the child left running when it is canceled or times out after it exited', async () => {
      const beats = newBeats(4)
      const exitsEarly = (childBeats: string[]) => {
        return `${livesWithGrandchild(childBeats, true)}\nsetTimeout(() => process.exit(0), 300)`
      }
      holdClock()
      const controller = new AbortController()
      const canceled = runProgram(process.execPath, ['-e', exitsEarly(beats.slice(0, 2))], {
        cancelSignal: controller.signal,
        reject: false,
      })
      const timedOut = runProgram(process.execPath, ['-e', exitsEarly(beats.slice(2))], {
        timeout: 1000,
        reject: false,
      })
      await Promise.all([hasExited(canceled), hasExited(timedOut)])
      controller.abort()
      vi.advanceTimersByTime(1000)
      const results = await Promise.all([canceled, timedOut])
      expect([results[0].isCanceled, results[1].timedOut]).toEqual([true, true])
      expect(await waitUntilGone(beats)).toEqual([])
    })

    it('should end them when this process exits, and leave a detached child running', async () => {
      // One grandchild in the group of the child, one detached
      const [detachedBeat, ...beats] = newBeats(5)
      const codes = [false, true].map((detached, index) => {
        return livesWithGrandchild(beats.slice(index * 2, index * 2 + 2), detached)
      })
      const parent = write(
        'parent.mts',
        [
          `import { runProgram } from ${moduleOf('runProgram')}`,
          `runProgram(process.execPath, ['-e', ${JSON.stringify(livesBy(JSON.stringify(detachedBeat)))}], { detached: true })`,
          `await Promise.all(${JSON.stringify(codes)}.map((code) => new Promise((resolve) => runProgram(process.execPath, ['-e', code]).stdout.once('data', resolve))))`,
          waitsFor(detachedBeat),
          'process.exit(0)',
        ].join('\n')
      )
      await runFile(parent, [], { timeout: EVENT_LIMIT_MS })
      expect(await waitUntilGone(beats)).toEqual([])
      expect(await goesOnLiving(detachedBeat)).toBe(true)
      stop(detachedBeat)
    })
  })

  describe('stopping it: a child of its own console (process group) is asked first, the same on every system', () => {
    // On Windows a real Ctrl+C, which node tells as SIGINT
    const onAsk = (then: string) => {
      return `for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => { ${then} })`
    }
    const plain = 'console.log("ready"); setTimeout(() => {}, 60000)'
    const answers = `${onAsk('console.log("was asked"); process.exit(0)')}\n${plain}`
    const stays = `${onAsk('console.log("was asked, stays")')}\n${plain}`
    const start = (code: string, options: RunNodeCommandOptions = {}) => {
      return runNodeCommand(code, [], { reject: false, ...options })
    }
    const isReady = (subprocess: ReturnType<typeof start>) => {
      return isUp(subprocess.stdout!)
    }
    const outcomeOf = async (subprocess: PromiseLike<unknown>) => {
      const { stdout, exitCode, signal, failed, isTerminated, isForcefullyTerminated, timedOut, isCanceled } =
        (await subprocess) as ExecaError<{}>
      return { stdout, exitCode, signal, failed, isTerminated, isForcefullyTerminated, timedOut, isCanceled }
    }
    const ended = { exitCode: undefined, failed: true, isTerminated: true, isForcefullyTerminated: false }
    const neither = { timedOut: false, isCanceled: false }
    const sigint = vi.fn()
    // Held: a child that answers late is not ended by `forceKillAfterDelay`
    beforeEach(() => {
      holdClock()
      return process.on('SIGINT', sigint)
    })
    afterEach(() => {
      return process.off('SIGINT', sigint)
    })

    it.runIf(isCtrlCTaken)(
      'should end it by kill(): as it answers, ended by the signal, or forcefully after forceKillAfterDelay (where Ctrl+C is not ignored)',
      async () => {
        // Its tree is ended also when it answers by exiting with a code
        const [grandchildBeat] = newBeats(1)
        const leavesGrandchild = [
          'const cp = require("child_process")',
          `cp.spawn(process.execPath, ["-e", ${JSON.stringify(livesBy(JSON.stringify(grandchildBeat)))}], { stdio: "ignore", detached: true, windowsHide: true })`,
          waitsFor(grandchildBeat),
          onAsk('console.log("was asked"); process.exit(0)'),
          'console.log("up")',
          'setTimeout(() => {}, 60000)',
        ].join('\n')
        const subprocesses = [
          start(leavesGrandchild),
          start(plain),
          start(plain),
          start(stays, { forceKillAfterDelay: 1000 }),
          start(plain),
        ]
        await Promise.all(subprocesses.map(isReady))
        const [answered, terminated, interrupted, forced, killed] = subprocesses
        answered.kill()
        terminated.kill()
        interrupted.kill('SIGINT')
        const hasAnswered = isUp(forced.stdout!)
        forced.kill()
        killed.kill('SIGKILL')
        await hasAnswered
        vi.advanceTimersByTime(1000)
        const [answer, ...rest] = await Promise.all(subprocesses.map(outcomeOf))
        expect(answer).toEqual({
          stdout: 'up\nwas asked',
          exitCode: 0,
          signal: undefined,
          failed: false,
          isTerminated: false,
          isForcefullyTerminated: false,
          ...neither,
        })
        expect(rest).toEqual([
          { stdout: 'ready', signal: 'SIGTERM', ...ended, ...neither },
          { stdout: 'ready', signal: 'SIGINT', ...ended, ...neither },
          {
            stdout: 'ready\nwas asked, stays',
            signal: 'SIGKILL',
            ...ended,
            isForcefullyTerminated: true,
            ...neither,
          },
          { stdout: 'ready', signal: 'SIGKILL', ...ended, ...neither },
        ])
        expect(await waitUntilGone([grandchildBeat])).toEqual([])
        expect(sigint).not.toHaveBeenCalled()
      }
    )

    it.runIf(isCtrlCTaken)(
      'should end it by timeout and cancelSignal as by kill() (where Ctrl+C is not ignored)',
      async () => {
        const controller = new AbortController()
        const canceled = start(plain, { cancelSignal: controller.signal })
        await isReady(canceled)
        controller.abort()
        const [timedOut, answered] = [plain, answers].map((code) => {
          return start(code, { timeout: 1000 })
        })
        await Promise.all([timedOut, answered].map(isReady))
        vi.advanceTimersByTime(1000)
        expect(await Promise.all([canceled, timedOut, answered].map(outcomeOf))).toEqual([
          { stdout: 'ready', signal: 'SIGTERM', ...ended, timedOut: false, isCanceled: true },
          { stdout: 'ready', signal: 'SIGTERM', ...ended, timedOut: true, isCanceled: false },
          {
            stdout: 'ready\nwas asked',
            exitCode: 0,
            signal: undefined,
            failed: true,
            isTerminated: false,
            isForcefullyTerminated: false,
            timedOut: true,
            isCanceled: false,
          },
        ])
      }
    )

    it.runIf(isWindows)(
      'should end at once on Windows a child that cmd.exe runs, which would ask "Terminate batch job (Y/N)?" and run on',
      async () => {
        const batch = write(
          'asked.cmd',
          `@echo off\r\n"${process.execPath}" -e "${answers.replaceAll('"', "'").replaceAll('\n', ';')}"\r\necho after node\r\n`
        )
        const subprocess = runFile(batch, [], { reject: false, all: true })
        await isUp(subprocess.stdout)
        subprocess.kill()
        const { all, signal } = await subprocess
        expect([all, signal]).toEqual(['ready', 'SIGTERM'])
      }
    )

    it.runIf(isWindows)(
      'should end at once on Windows a child in the console of this process: Ctrl+C would reach this process too',
      async () => {
        // In a hidden console of its own, it runs a child in its console and ends it
        const harness = write(
          'ask/shared-console.mts',
          [
            `import { runNodeCommand } from ${moduleOf('runNodeCommand')}`,
            `import fs from 'node:fs'`,
            `const [log] = process.argv.slice(2)`,
            `process.on('SIGINT', () => fs.appendFileSync(log, 'parent got Ctrl+C\\n'))`,
            `const child = ${JSON.stringify(`${onAsk('require("fs").appendFileSync(process.argv[1], "child got Ctrl+C\\n"); process.exit(0)')}\nrequire("fs").appendFileSync(process.argv[1], "child ready\\n")\nsetTimeout(() => {}, 60000)`)}`,
            `const subprocess = runNodeCommand(child, [log], { reject: false, stdout: 'inherit' })`,
            `while (!fs.existsSync(log)) await new Promise((resolve) => setTimeout(resolve, 50))`,
            `subprocess.kill()`,
            `const { signal } = await subprocess`,
            `await new Promise((resolve) => setTimeout(resolve, 500))`,
            `fs.appendFileSync(log, 'ended by ' + signal + '\\n')`,
            `process.exit(0)`,
          ].join('\n')
        )
        const log = path.join(base, 'ask', 'shared-console.log')
        await runFile(harness, [log])
        expect(fs.readFileSync(log, 'utf8').trim().split('\n')).toEqual(['child ready', 'ended by SIGTERM'])
      }
    )
  })

  it('should leave a failure that nobody handles unhandled, which ends this process, as execa does', async () => {
    const parent = write(
      'unawaited.mts',
      [
        `import { runProgram } from ${moduleOf('runProgram')}`,
        `const { nodeChildProcess } = runProgram(process.execPath, ['-e', 'process.exit(3)'])`,
        `nodeChildProcess.once('close', () => setTimeout(() => console.log('swallowed'), 1000))`,
      ].join(String.fromCharCode(10))
    )
    const { exitCode, stdout, stderr } = await runFile(parent, [], { reject: false })
    expect([exitCode, stdout]).toEqual([1, ''])
    expect(stderr).toContain('Command failed with exit code 3')
  })
})
