import { ExecaError } from '../ExecaError'
import type { RunOptions } from '../types/RunOptions'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import findProgramOnPathOfChild from '../internal/findProgramOnPathOfChild'
import fs from 'node:fs'
import getWindowsJobHelperOfThisProcess from '../internal/getWindowsJobHelperOfThisProcess'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { run } from '../run'
import { vi } from 'vitest'

const isWindows = process.platform === 'win32'
const hasPwsh = findProgramOnPathOfChild('pwsh', {}) !== undefined
const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'run-')))
const write = (file: string, content: string, mode?: number) => {
  fs.mkdirSync(path.dirname(path.join(base, file)), { recursive: true })
  fs.writeFileSync(path.join(base, file), content, { mode })
  return path.join(base, file)
}
const runTs = JSON.stringify(new URL('../run.ts', import.meta.url).href)
// Each fixture writes what it got: its arguments, and the node flags it runs with
const report = 'console.log(JSON.stringify({ args: process.argv.slice(2), execArgv: process.execArgv }))'
const reported = (stdout: string) =>
  JSON.parse(stdout.trim().split('\n').at(-1)!) as { args: string[]; execArgv: string[] }
// What no command line quoting may change
const HOSTILE = ['a b', '"', "'", '$HOME', '%PATH%', '`', '\\', 'a\\"b', '&|<>^', '*', 'æøå', '', '‘q’', 'end\\']
const HOSTILE_WITH_LINE_BREAK = [...HOSTILE, 'line\nbreak']
const splitByNul = (stdout: string) => stdout.split('\0').slice(0, -1)

const isAlive = (pid: number) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}
const waitUntilGone = async (pids: number[]) => {
  for (let tries = 0; pids.some(isAlive) && tries < 100; tries++) {
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  const alive = pids.filter(isAlive)
  alive.forEach((pid) => process.kill(pid))
  return alive
}
/** A script that starts a node child that waits a minute and holds the output, and prints the ids of both. */
const startsGrandchild = (detached = false) =>
  [
    'const cp = require("child_process")',
    `const grandchild = cp.spawn(process.execPath, ["-e", "setTimeout(() => {}, 60000)"], { stdio: ["ignore", "inherit", "inherit"], detached: ${detached}, windowsHide: true })`,
    'console.log(process.pid, grandchild.pid)',
  ].join('\n')
/** The ids of the processes whose command line holds a marker: found without parent ids. */
const pidsOfProcessesWhoseCommandLineHolds = async (marker: string) => {
  const query = `Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*${marker}*' -and $_.Name -ne 'powershell.exe' } | ForEach-Object { $_.ProcessId }`
  const { stdout } = await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', query])
  return stdout.split(/\r?\n/).filter(Boolean).map(Number)
}
const hasGitBash = isWindows && findProgramOnPathOfChild('git', {}) !== undefined
// As the job helper found it: where an ancestor turned it off (Git Bash does), no Ctrl+C reaches a child on Windows
const jobHelper = isWindows ? getWindowsJobHelperOfThisProcess() : undefined
jobHelper?.waitWhileStarting(10_000)
const isCtrlCTaken = jobHelper?.canAsk() ?? true
const firstLineOf = (stdout: NodeJS.ReadableStream) =>
  new Promise<number[]>((resolve) =>
    stdout.once('data', (data) => resolve(String(data).trim().split(' ').map(Number)))
  )

describe(run.name, () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })
  afterAll(() => fs.rmSync(base, { recursive: true, force: true }))

  describe('targets', () => {
    it('should start a program as execa does, and give execa result', async () => {
      const { stdout, exitCode } = await run(process.execPath, [write('program.cjs', report), 'a b', '%x%'])
      expect(exitCode).toBe(0)
      expect(reported(stdout).args).toEqual(['a b', '%x%'])
    })

    it('should look for a program on the PATH only, never in cwd, whatever NoDefaultCurrentDirectoryInExePath is', async () => {
      const cwd = path.join(base, 'own-cwd')
      const name = 'own-tool-of-run'
      const program = (folder: string, says: string) =>
        isWindows
          ? write(`${folder}/${name}.cmd`, `@echo ${says}\r\n`)
          : write(`${folder}/${name}`, `#!/bin/sh\necho ${says}\n`, 0o755)
      program('own-cwd', 'cwd')
      program('own-path', 'path')
      const env = { PATH: `${path.join(base, 'own-path')}${path.delimiter}${process.env.PATH}` }
      // execa reads it, on Windows only
      for (const value of isWindows ? [undefined, '1'] : [undefined]) {
        vi.stubEnv('NoDefaultCurrentDirectoryInExePath', value)
        expect(() => run(name, [], { cwd })).toThrow(`The program ${name} is not found on the PATH.`)
        expect((await run(name, [], { cwd, env })).stdout).toBe('path')
      }
    })

    it.runIf(!isWindows)(
      'should start the program found on the PATH, not the one of cwd that an empty folder of the PATH names to the system',
      async () => {
        const name = 'own-tool-of-run-empty'
        write(`empty-cwd/${name}`, '#!/bin/sh\necho cwd\n', 0o755)
        write(`empty-path/${name}`, '#!/bin/sh\necho path\n', 0o755)
        const env = {
          PATH: `${process.env.PATH}${path.delimiter}${path.delimiter}${path.join(base, 'empty-path')}`,
        }
        expect((await run(name, [], { cwd: path.join(base, 'empty-cwd'), env })).stdout).toBe('path')
      }
    )

    it('should run a file by its extension', { timeout: 30_000 }, async () => {
      const js = write('report.cjs', report)
      expect(reported((await run({ file: js }, ['x'])).stdout)).toEqual({ args: ['x'], execArgv: [] })
      const flagged = await run({ file: js }, [], { nodeOptions: ['--no-warnings'] })
      expect(reported(flagged.stdout).execArgv).toEqual(['--no-warnings'])
      const ts = write(
        'typed.ts',
        'const typed: string[] = process.argv.slice(2)\nconsole.log(JSON.stringify({ args: typed }))\n'
      )
      expect(reported((await run({ file: ts }, ['a b'])).stdout).args).toEqual(['a b'])
      const sh = write('args.sh', 'printf "%s|" "$0" "$@"\n')
      expect((await run({ file: sh }, ['a b', "'"])).stdout).toBe(`${sh}|a b|'|`)
      if (isWindows) {
        const cmd = write('echo.cmd', '@echo off\r\necho %1\r\n')
        expect((await run({ file: cmd }, ['a & b'])).stdout).toBe('"a & b"')
      }
    })

    it(
      'should run a file with a shebang by the interpreter it names, on every system and with no exec bit',
      { timeout: 30_000 },
      async () => {
        const node = write('shebang/node-tool', `#!/usr/bin/env -S node --no-warnings\n${report}`)
        expect(reported((await run({ file: node }, ['a b'])).stdout)).toEqual({
          args: ['a b'],
          execArgv: ['--no-warnings'],
        })
        const sh = write('shebang/sh-tool', `#!/bin/sh\nfor a in "$@"; do printf '%s\\0' "$a"; done\n`)
        expect(splitByNul((await run({ file: sh }, HOSTILE_WITH_LINE_BREAK)).stdout)).toEqual(
          HOSTILE_WITH_LINE_BREAK
        )
        const bash = write('shebang/bash-tool', '#!/bin/bash -e\nfalse\necho not reached\n')
        const strict = await run({ file: bash }, [], { reject: false })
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
        expect(reported((await run({ file: other }, ['a b'], { env })).stdout).args).toEqual([
          '--flag',
          other,
          'a b',
        ])
        expect(() => run({ file: other })).toThrow(
          `The file ${other} names my-interpreter in its shebang, and my-interpreter is not on the PATH.`
        )
      }
    )

    it.runIf(hasPwsh)('should run a .ps1 file as it is', { timeout: 30_000 }, async () => {
      const ps1 = write('args.ps1', '$args -join "|"\n$ErrorActionPreference\n')
      expect((await run({ file: ps1 }, ['a b', "'"])).stdout.split(/\r?\n/)).toEqual(["a b|'", 'Continue'])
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
      expect(reported((await run({ bin: 'js-bin' }, args, { cwd })).stdout)).toEqual({ args, execArgv: [] })
      expect(reported((await run({ bin: 'sb', of: 'shebang-bin' }, args, { cwd })).stdout)).toEqual({
        args,
        execArgv: ['--no-warnings'],
      })
      expect(reported((await run({ bin: 'native-bin' }, args, { cwd })).stdout).args).toEqual(args)
    })

    it(
      'should run a script, and a package that is not installed, by the package manager of the repo',
      { timeout: 60_000 },
      async () => {
        const cwd = path.join(base, 'npm-repo')
        write('npm-repo/package-lock.json', '{}')
        write('npm-repo/report.cjs', report)
        write(
          'npm-repo/package.json',
          JSON.stringify({ name: 'npm-repo', scripts: { report: 'node report.cjs' } })
        )
        write('local-tool/package.json', JSON.stringify({ name: 'local-tool', version: '1.0.0', bin: 'cli.js' }))
        write('local-tool/cli.js', `#!/usr/bin/env node\n${report}`)
        expect(reported((await run({ script: 'report' }, ['--flag'], { cwd })).stdout).args).toEqual(['--flag'])
        const dlx = await run({ dlx: path.join(base, 'local-tool'), bin: 'local-tool' }, ['a b'], { cwd })
        expect(reported(dlx.stdout).args).toEqual(['a b'])
      }
    )
  })

  describe('code, with args that reach it as they are', () => {
    it('should run JavaScript code by node', async () => {
      const { stdout } = await run(
        { node: 'console.log(JSON.stringify(process.argv.slice(1)))' },
        HOSTILE_WITH_LINE_BREAK
      )
      expect(JSON.parse(stdout)).toEqual(HOSTILE_WITH_LINE_BREAK)
    })

    it('should give a node child an IPC channel only when asked: a tool may take one to mean it is a worker', async () => {
      const hasSend = 'console.log(typeof process.send)'
      expect((await run({ node: hasSend })).stdout).toBe('undefined')
      expect((await run({ node: hasSend }, [], { ipc: true })).stdout).toBe('function')
    })

    it('should let this process exit before a detached node child it unrefs', { timeout: 30_000 }, async () => {
      const parent = write(
        'detached-parent.mts',
        [
          `import { run } from ${runTs}`,
          `const daemon = run({ node: 'setTimeout(() => {}, 15000)' }, [], { detached: true, stdio: 'ignore' })`,
          'daemon.nodeChildProcess.unref()',
          'console.log(daemon.pid)',
        ].join('\n')
      )
      const startedAt = Date.now()
      const daemonPid = Number((await run({ file: parent }, [], { timeout: 20_000 })).stdout)
      expect(Date.now() - startedAt).toBeLessThan(10_000)
      expect(isAlive(daemonPid)).toBe(true)
      process.kill(daemonPid)
    })

    it('should run bash and sh code, on Windows by the bash of Git, strict', { timeout: 30_000 }, async () => {
      const printArgs = `for a in "$@"; do printf '%s\\0' "$a"; done`
      expect(splitByNul((await run({ bash: printArgs }, HOSTILE_WITH_LINE_BREAK)).stdout)).toEqual(
        HOSTILE_WITH_LINE_BREAK
      )
      expect(splitByNul((await run({ sh: printArgs }, HOSTILE_WITH_LINE_BREAK)).stdout)).toEqual(
        HOSTILE_WITH_LINE_BREAK
      )
      // The code itself, with each value in it as a literal of bash
      const literals = HOSTILE.map((value) => `'${value.replaceAll("'", "'\\''")}'`).join(' ')
      expect(splitByNul((await run({ bash: `printf '%s\\0' ${literals}` })).stdout)).toEqual(HOSTILE)
      expect((await run({ bash: 'echo "æøå €"' })).stdout).toBe('æøå €')
      // A failing line in the middle fails the run, also in a pipe for bash
      const failsInMiddle = await run({ bash: 'echo one\nfalse | cat\necho two' }, [], { reject: false })
      expect([failsInMiddle.exitCode, failsInMiddle.stdout]).toEqual([1, 'one'])
      const shFailsInMiddle = await run({ sh: 'echo one\nfalse\necho two' }, [], { reject: false })
      expect([shFailsInMiddle.exitCode, shFailsInMiddle.stdout]).toEqual([1, 'one'])
      // Strict mode is the code's to turn off
      expect((await run({ bash: 'set +e\nfalse\necho two' })).stdout).toBe('two')
    })

    it.runIf(hasPwsh)(
      'should run PowerShell 7 code strict, with output in UTF-8 and stderr as text',
      { timeout: 30_000 },
      async () => {
        const printArgs = 'foreach ($a in $args) { [Console]::Out.Write($a + [char]0) }'
        const hostile = [...HOSTILE_WITH_LINE_BREAK, '‚‛x', "''", '$(whoami)', '@(1)']
        expect(splitByNul((await run({ pwsh: printArgs }, hostile)).stdout)).toEqual(hostile)
        const native = isWindows ? 'cmd /c "echo æøå €"' : "sh -c 'echo æøå €'"
        expect((await run({ pwsh: `Write-Output 'æøå €'\n${native}` })).stdout.split(/\r?\n/)).toEqual([
          'æøå €',
          'æøå €',
        ])
        const cmdletFails = await run(
          { pwsh: 'Write-Output one\nGet-Item ./no-such-file\nWrite-Output two' },
          [],
          {
            reject: false,
          }
        )
        expect([cmdletFails.exitCode, cmdletFails.stdout]).toEqual([1, 'one'])
        expect(cmdletFails.stderr).toContain('no-such-file')
        expect(cmdletFails.stderr).not.toContain('CLIXML')
        const programFails = await run(
          { pwsh: `Write-Output one\n${isWindows ? 'cmd /c exit 3' : "sh -c 'exit 3'"}\nWrite-Output two` },
          [],
          { reject: false }
        )
        expect([programFails.exitCode, programFails.stdout]).toEqual([1, 'one'])
        expect(programFails.stderr).not.toContain('CLIXML')
        expect(
          (await run({ pwsh: 'Write-Progress -Activity a -Status b; exit 4' }, [], { reject: false })).stderr
        ).toBe('')
      }
    )

    it.runIf(isWindows)('should run cmd code, with output in UTF-8', async () => {
      expect((await run({ cmd: 'echo æøå € & echo "a & b" %OS% 100%' })).stdout).toBe(
        'æøå € \r\n"a & b" Windows_NT 100%'
      )
      expect((await run({ cmd: 'exit /b 3' }, [], { reject: false })).exitCode).toBe(3)
    })
  })

  describe('a cancelSignal aborted before the start', () => {
    const writesMarker = 'require("fs").writeFileSync(process.argv[1], "started")'

    it('should not start the child, and reject as execa does for a cancel', async () => {
      const marker = path.join(base, 'aborted-marker.txt')
      const reason = new Error('stop it')
      const subprocess = run({ node: writesMarker }, [marker], {
        cancelSignal: AbortSignal.abort(reason),
        all: true,
      })
      expect(subprocess.pid).toBeUndefined()
      const error = (await subprocess.catch((error: unknown) => error)) as ExecaError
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
      await new Promise((resolve) => setTimeout(resolve, 500))
      expect(fs.existsSync(marker)).toBe(false)
    })

    it('should resolve with that error as execa does with reject: false, with its output as the options shape it', async () => {
      const result = await run('git', ['--version'], {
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
      const withCode = await run('git', [], { cancelSignal: AbortSignal.abort(coded), reject: false })
      const withText = await run('git', [], { cancelSignal: AbortSignal.abort('enough'), reject: false })
      expect([withCode.code, withText.originalMessage]).toEqual(['E_STOP', 'enough'])
    })

    it('should still throw before the start for what is wrong with the call', () => {
      expect(() => run('no-such-program-of-run', [], { cancelSignal: AbortSignal.abort() })).toThrow(
        'is not found on the PATH.'
      )
    })
  })

  describe('failing before the start, never as a run that failed', () => {
    it('should throw for a program that is not there, also with reject: false', () => {
      expect(() => run('no-such-program-of-run', [], { reject: false })).toThrow(
        'The program no-such-program-of-run is not found on the PATH.'
      )
    })

    it('should throw for a file that is not a program, never open it by its association', () => {
      const notes = write('notes.txt', 'hello')
      expect(() => run({ file: notes }, [], { reject: false })).toThrow(`The file ${notes} is not a program that`)
    })

    it.runIf(isWindows)('should throw for a command line that is too long for Windows or cmd.exe', () => {
      expect(() => run(process.execPath, ['-e', '', 'x'.repeat(40_000)])).toThrow(
        'characters long: Windows starts a process with one of 32767 at most.'
      )
      const cmd = write('long.cmd', '@echo off\r\n')
      expect(() => run({ file: cmd }, ['x'.repeat(9000)])).toThrow(
        'characters long: cmd.exe runs one of 8191 at most.'
      )
      expect(() => run({ cmd: `echo ${'x'.repeat(9000)}` })).toThrow(
        'cmd.exe runs a command line of 8191 at most.'
      )
    })
  })

  describe('defaults that differ from execa', () => {
    it('should give the child nothing to read unless asked, and what is asked', async () => {
      const reads =
        'let read = ""; process.stdin.on("data", (d) => (read += d)).on("end", () => console.log(`end ${read}`))'
      expect((await run(process.execPath, ['-e', reads])).stdout).toBe('end ')
      expect((await run(process.execPath, ['-e', reads], { input: 'typed' })).stdout).toBe('end typed')
    })

    it('should keep this process from ending on Ctrl+C while a child that reads the terminal runs', async () => {
      const keep = vi.spyOn(process, 'on')
      const subprocess = run(process.execPath, ['-e', ''], { stdin: 'inherit' })
      const kept = keep.mock.calls.find(([event]) => event === 'SIGINT')![1]
      expect(process.listeners('SIGINT')).toContain(kept)
      // The run is over when the child has closed, which can come after the subprocess settled
      const closed = new Promise((resolve) => subprocess.nodeChildProcess.once('close', resolve))
      await subprocess
      await closed
      expect(process.listeners('SIGINT')).not.toContain(kept)
    })

    it('should throw for a ctrlC that cannot be kept', () => {
      expect(() => run(process.execPath, ['-e', ''], { ctrlC: 'parent', stdin: 'inherit' })).toThrow(
        "ctrlC: 'parent' cannot be kept"
      )
    })
  })

  describe('onLine', () => {
    const writes = 'console.log("a\\r\\nb"); console.error("c"); process.stdout.write("d")'
    const told = () => {
      const lines: string[] = []
      return { lines, onLine: (line: string, stream: string) => lines.push(`${stream}: ${line}`) }
    }

    it('should be told each line without its line break, and leave the result as without it', async () => {
      const { lines, onLine } = told()
      const result = await run({ node: writes }, [], { onLine, all: true, stripFinalNewline: false })
      expect(lines.filter((line) => line.startsWith('stdout'))).toEqual(['stdout: a', 'stdout: b', 'stdout: d'])
      expect(lines.filter((line) => line.startsWith('stderr'))).toEqual(['stderr: c'])
      const without = await run({ node: writes }, [], { all: true, stripFinalNewline: false })
      expect([result.stdout, result.stderr]).toEqual([without.stdout, without.stderr])
      // The two streams come in the order they are read: the same characters, whatever the order
      expect([...result.all].sort()).toEqual([...without.all].sort())
    })

    it('should be told each line as it comes', { timeout: 30_000 }, async () => {
      const controller = new AbortController()
      const result = await run({ node: 'console.log("up"); setTimeout(() => {}, 60000)' }, [], {
        cancelSignal: controller.signal,
        onLine: () => controller.abort(),
        reject: false,
      })
      expect([result.isCanceled, result.stdout]).toEqual([true, 'up'])
    })

    it('should be told the lines before the transforms and values of stdout, stderr or stdio given', async () => {
      const upper = function* (line: unknown) {
        yield String(line).toUpperCase()
      }
      const first = told()
      const transformed = await run({ node: writes }, [], { onLine: first.onLine, stdout: [upper], lines: true })
      expect(transformed.stdout).toEqual(['A', 'B', 'D'])
      expect(first.lines).toContain('stdout: a')
      const second = told()
      const { stdout } = await run({ node: writes }, [], {
        onLine: second.onLine,
        stdio: ['ignore', 'pipe', 'pipe'],
      })
      expect(stdout).toBe('a\r\nb\nd')
      expect(second.lines).toContain('stderr: c')
      const third = told()
      await run({ node: writes }, [], { onLine: third.onLine, stdio: 'pipe' })
      expect(third.lines).toHaveLength(4)
    })

    it('should not be told a stream that is not piped, and throw when neither is', async () => {
      const { lines, onLine } = told()
      const result = await run({ node: writes }, [], { onLine, stderr: 'ignore' })
      expect([lines, result.stderr]).toEqual([['stdout: a', 'stdout: b', 'stdout: d'], undefined])
      expect(() => run({ node: writes }, [], { onLine, stdio: 'ignore' })).toThrow(
        'onLine is never told a line: neither stdout nor stderr is piped.'
      )
      expect(() => run({ node: writes }, [], { onLine, stdout: 'ignore', stderr: ['inherit'] })).toThrow(
        'neither stdout nor stderr is piped'
      )
    })

    it('should throw for an encoding in which execa gives a transform bytes, not lines', () => {
      expect(() => run({ node: writes }, [], { onLine: () => {}, encoding: 'buffer' })).toThrow(
        "onLine cannot be told lines with encoding: 'buffer': execa gives bytes, not lines."
      )
    })

    it('should not reach execa as an option', async () => {
      const options: object[] = []
      await run({ node: '' }, [], {
        onLine: () => {},
        verbose: (_line, { options: given }) => void options.push(given),
      })
      expect(options.length).toBeGreaterThan(0)
      expect(options.filter((given) => 'onLine' in given)).toEqual([])
    })
  })

  describe('Ctrl+C of the terminal, as a real one reaches a console on Windows and a process group elsewhere', () => {
    // A process in a hidden console of its own (elsewhere: a process group of its own) starts a child, then sends
    // Ctrl+C to that console (that group), and writes what came
    const sendCtrlC = isWindows
      ? [
          `const send = "Add-Type -Namespace W -Name K -MemberDefinition '[DllImport(\\"kernel32.dll\\")] public static extern bool GenerateConsoleCtrlEvent(uint e, uint g); [DllImport(\\"kernel32.dll\\")] public static extern bool SetConsoleCtrlHandler(System.IntPtr h, bool add);'; [void][W.K]::SetConsoleCtrlHandler([System.IntPtr]::Zero, $true); [void][W.K]::GenerateConsoleCtrlEvent(0, 0); Start-Sleep -Milliseconds 300"`,
          `cp.spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', send], { stdio: 'inherit', windowsHide: true })`,
        ]
      : [`process.kill(-process.pid, 'SIGINT')`]
    const harness = write(
      'ctrl-c/harness.mts',
      [
        `import { run } from ${runTs}`,
        `import cp from 'node:child_process'`,
        `import fs from 'node:fs'`,
        `const [log, ctrlC, stream] = process.argv.slice(2)`,
        `const child = 'const fs = require("fs"); fs.appendFileSync(process.argv[1], "child " + process.pid + "\\\\n"); process.on("SIGINT", () => { fs.appendFileSync(process.argv[1], "child got Ctrl+C\\\\n"); process.exit(0) }); setTimeout(() => {}, 30000)'`,
        `run({ node: child }, [log], { reject: false, ...(stream === 'none' ? {} : { [stream]: 'inherit' }), ...(ctrlC === 'default' ? {} : { ctrlC }) })`,
        `while (!fs.existsSync(log)) await new Promise((resolve) => setTimeout(resolve, 50))`,
        ...sendCtrlC,
        `await new Promise((resolve) => setTimeout(resolve, 1500))`,
        `fs.appendFileSync(log, 'parent survived\\n')`,
        `process.exit(0)`,
      ].join('\n')
    )
    const ctrlCReaches = async (ctrlC: string, stream: string) => {
      const log = path.join(base, 'ctrl-c', `${ctrlC}-${stream}.log`)
      await run({ file: harness }, [log, ctrlC, stream], { reject: false, timeout: 40_000, detached: !isWindows })
      const lines = fs.readFileSync(log, 'utf8').trim().split('\n')
      const childPid = Number(lines[0].split(' ')[1])
      return { child: lines.includes('child got Ctrl+C'), parent: !lines.includes('parent survived'), childPid }
    }

    it.runIf(isCtrlCTaken)(
      'should give it to the child only, to both, or to this process only',
      { timeout: 90_000 },
      async () => {
        const [child, both, parent] = await Promise.all([
          ctrlCReaches('child', 'stdin'),
          ctrlCReaches('default', 'stdout'),
          ctrlCReaches('parent', 'none'),
        ])
        expect([child.child, child.parent]).toEqual([true, false])
        expect([both.child, both.parent]).toEqual([true, true])
        expect([parent.child, parent.parent]).toEqual([false, true])
        // This process ended on it, and its exit ended the child
        expect(await waitUntilGone([parent.childPid])).toEqual([])
      }
    )
  })

  describe('ending every process the child started', () => {
    it.runIf(hasGitBash)(
      'should end on Windows what Git Bash started, whose parent is gone, when the run times out',
      { timeout: 60_000 },
      async () => {
        // msys starts a program by a process that exits: the program's parent id names a process that is gone
        const marker = `31.${process.pid}${Date.now() % 10_000}`
        const startedAt = Date.now()
        try {
          const result = await run({ bash: `sleep ${marker} & sleep ${marker}1 & wait` }, [], {
            timeout: 1500,
            reject: false,
          })
          expect(result.timedOut).toBe(true)
          // Ended at once: msys ignores Ctrl+C of a console that is not its terminal
          expect(Date.now() - startedAt).toBeLessThan(5000)
          expect(await pidsOfProcessesWhoseCommandLineHolds(marker)).toEqual([])
        } finally {
          ;(await pidsOfProcessesWhoseCommandLineHolds(marker)).forEach((pid) => process.kill(pid))
        }
      }
    )

    it('should end them when the child is canceled', { timeout: 30_000 }, async () => {
      const controller = new AbortController()
      const subprocess = run(process.execPath, ['-e', `${startsGrandchild()}\nsetTimeout(() => {}, 60000)`], {
        cancelSignal: controller.signal,
        reject: false,
      })
      const pids = await firstLineOf(subprocess.stdout)
      controller.abort()
      expect((await subprocess).isCanceled).toBe(true)
      expect(await waitUntilGone(pids)).toEqual([])
    })

    it(
      'should end at the timeout a detached process that the child started while it runs',
      { timeout: 30_000 },
      async () => {
        const startedAt = Date.now()
        const subprocess = run(
          process.execPath,
          ['-e', `${startsGrandchild(true)}\nsetTimeout(() => {}, 60000)`],
          {
            timeout: 1000,
            reject: false,
          }
        )
        const pids = await firstLineOf(subprocess.stdout)
        expect((await subprocess).timedOut).toBe(true)
        expect(Date.now() - startedAt).toBeLessThan(6000)
        expect(await waitUntilGone(pids)).toEqual([])
      }
    )

    it.runIf(!isWindows)(
      'should end with a child that shares Ctrl+C (ctrlC: both) the processes in its group',
      { timeout: 30_000 },
      async () => {
        const subprocess = run(process.execPath, ['-e', `${startsGrandchild()}\nsetTimeout(() => {}, 60000)`], {
          ctrlC: 'both',
          timeout: 1000,
          reject: false,
        })
        const pids = await firstLineOf(subprocess.stdout)
        expect((await subprocess).timedOut).toBe(true)
        expect(await waitUntilGone(pids)).toEqual([])
      }
    )

    it(
      'should end them hidden on Windows also when the caller sets killDescendants: true, and not with false',
      { timeout: 30_000 },
      async () => {
        // A detached grandchild: on Windows not in the job that ends what node started when the child ends, elsewhere
        // not in the process group of the child
        const code = `${startsGrandchild(true)}\nsetTimeout(() => {}, 60000)`
        const withTrue = run(process.execPath, ['-e', code], {
          killDescendants: true,
          timeout: 1000,
          reject: false,
        })
        const pids = await firstLineOf(withTrue.stdout)
        await withTrue
        expect(await waitUntilGone(pids)).toEqual([])
        const withFalse = run(process.execPath, ['-e', code], {
          killDescendants: false,
          timeout: 1000,
          reject: false,
        })
        const [childPid, grandchildPid] = await firstLineOf(withFalse.stdout)
        await new Promise((resolve) => withFalse.nodeChildProcess.once('exit', resolve))
        await new Promise((resolve) => setTimeout(resolve, 500))
        expect([isAlive(childPid), isAlive(grandchildPid)]).toEqual([false, true])
        process.kill(grandchildPid)
        await withFalse
      }
    )

    it('should leave running what a run that settles by itself started', { timeout: 30_000 }, async () => {
      const startsDaemon = [
        'const cp = require("child_process")',
        'const daemon = cp.spawn(process.execPath, ["-e", "setTimeout(() => {}, 60000)"], { stdio: "ignore", detached: true, windowsHide: true })',
        'daemon.unref()',
        'console.log(daemon.pid)',
      ].join('\n')
      const controller = new AbortController()
      const { stdout } = await run(process.execPath, ['-e', startsDaemon], { cancelSignal: controller.signal })
      controller.abort()
      await new Promise((resolve) => setTimeout(resolve, 1000))
      expect(isAlive(Number(stdout))).toBe(true)
      process.kill(Number(stdout))
    })

    it(
      'should end what a run inside the child started, also when the child is ended without a chance to end it',
      { timeout: 40_000 },
      async () => {
        const nested = write(
          'nested.mts',
          [
            `import { run } from ${runTs}`,
            `const inner = run(process.execPath, ['-e', ${JSON.stringify(`${startsGrandchild(true)}\nsetTimeout(() => {}, 60000)`)}], { extendEnv: false })`,
            'inner.stdout.once("data", (data) => console.log(String(data).trim()))',
            'await inner',
          ].join('\n')
        )
        const outer = run({ file: nested }, [], { reject: false })
        const pids = await firstLineOf(outer.stdout)
        outer.kill('SIGKILL')
        expect((await outer).isTerminated).toBe(true)
        expect(await waitUntilGone(pids)).toEqual([])
      }
    )

    it(
      'should end what the child left running when it is canceled or times out after it exited',
      { timeout: 30_000 },
      async () => {
        const exitsEarly = `${startsGrandchild(true)}\nsetTimeout(() => process.exit(0), 300)`
        const controller = new AbortController()
        const canceled = run(process.execPath, ['-e', exitsEarly], {
          cancelSignal: controller.signal,
          reject: false,
        })
        const timedOut = run(process.execPath, ['-e', exitsEarly], { timeout: 1500, reject: false })
        const pids = (await Promise.all([firstLineOf(canceled.stdout), firstLineOf(timedOut.stdout)])).flat()
        await new Promise((resolve) => setTimeout(resolve, 1000))
        controller.abort()
        await Promise.all([canceled, timedOut])
        expect(await waitUntilGone(pids)).toEqual([])
      }
    )

    it(
      'should end them when this process exits, and leave a detached child running',
      { timeout: 40_000 },
      async () => {
        // One grandchild in the group of the child, one detached
        const codes = [false, true].map((detached) => `${startsGrandchild(detached)}\nsetTimeout(() => {}, 60000)`)
        const parent = write(
          'parent.mts',
          [
            `import { run } from ${runTs}`,
            `const detached = run(process.execPath, ['-e', 'setTimeout(() => {}, 60000)'], { detached: true })`,
            `const lines = await Promise.all(${JSON.stringify(codes)}.map((code) => new Promise((resolve) => run(process.execPath, ['-e', code]).stdout.once('data', (data) => resolve(String(data).trim())))))`,
            'console.log(...lines, detached.pid)',
            'process.exit(0)',
          ].join('\n')
        )
        const { stdout } = await run({ file: parent }, [], { timeout: 30_000 })
        const pids = stdout.trim().split(' ').map(Number)
        const detachedPid = pids.pop()!
        expect(await waitUntilGone(pids)).toEqual([])
        expect(isAlive(detachedPid)).toBe(true)
        process.kill(detachedPid)
      }
    )
  })

  describe('stopping it: a child of its own console (process group) is asked first, the same on every system', () => {
    // On Windows a real Ctrl+C, which node tells as SIGINT
    const onAsk = (then: string) =>
      `for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => { ${then} })`
    const plain = 'console.log("ready"); setTimeout(() => {}, 60000)'
    const answers = `${onAsk('console.log("was asked"); process.exit(0)')}\n${plain}`
    const stays = `${onAsk('console.log("was asked, stays")')}\n${plain}`
    const start = (code: string, options: RunOptions = {}) =>
      run({ node: code }, [], { reject: false, ...options })
    const isReady = (subprocess: ReturnType<typeof start>) =>
      new Promise((resolve) => subprocess.stdout!.once('data', resolve))
    const outcomeOf = async (subprocess: PromiseLike<unknown>) => {
      const { stdout, exitCode, signal, failed, isTerminated, isForcefullyTerminated, timedOut, isCanceled } =
        (await subprocess) as ExecaError<{}>
      return { stdout, exitCode, signal, failed, isTerminated, isForcefullyTerminated, timedOut, isCanceled }
    }
    const ended = { exitCode: undefined, failed: true, isTerminated: true, isForcefullyTerminated: false }
    const neither = { timedOut: false, isCanceled: false }
    const sigint = vi.fn()
    beforeEach(() => process.on('SIGINT', sigint))
    afterEach(() => process.off('SIGINT', sigint))

    it.runIf(isCtrlCTaken)(
      'should end it by kill(): as it answers, ended by the signal, or forcefully after forceKillAfterDelay',
      { timeout: 30_000 },
      async () => {
        // Its tree is ended also when it answers by exiting with a code
        const leavesGrandchild = [
          'const cp = require("child_process")',
          'const grandchild = cp.spawn(process.execPath, ["-e", "setTimeout(() => {}, 60000)"], { stdio: "ignore", detached: true, windowsHide: true })',
          onAsk('console.log("was asked"); process.exit(0)'),
          'console.log(grandchild.pid)',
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
        forced.kill()
        killed.kill('SIGKILL')
        const [answer, ...rest] = await Promise.all(subprocesses.map(outcomeOf))
        const grandchildPid = Number(answer.stdout!.split('\n')[0])
        expect({ ...answer, stdout: answer.stdout!.split('\n')[1] }).toEqual({
          stdout: 'was asked',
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
        expect(await waitUntilGone([grandchildPid])).toEqual([])
        expect(sigint).not.toHaveBeenCalled()
      }
    )

    it.runIf(isCtrlCTaken)(
      'should end it by timeout and cancelSignal as by kill()',
      { timeout: 30_000 },
      async () => {
        const controller = new AbortController()
        const canceled = start(plain, { cancelSignal: controller.signal })
        await isReady(canceled)
        controller.abort()
        // Long enough for node to start and listen
        const [timedOut, answered] = [plain, answers].map((code) => start(code, { timeout: 3000 }))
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
      { timeout: 30_000 },
      async () => {
        const batch = write(
          'asked.cmd',
          `@echo off\r\n"${process.execPath}" -e "${answers.replaceAll('"', "'").replaceAll('\n', ';')}"\r\necho after node\r\n`
        )
        const subprocess = run({ file: batch }, [], { reject: false, all: true })
        await new Promise((resolve) => subprocess.stdout.once('data', resolve))
        subprocess.kill()
        const { all, signal } = await subprocess
        expect([all, signal]).toEqual(['ready', 'SIGTERM'])
      }
    )

    it.runIf(isWindows)(
      'should end at once on Windows a child in the console of this process: Ctrl+C would reach this process too',
      { timeout: 40_000 },
      async () => {
        // In a hidden console of its own, it runs a child in its console and ends it
        const harness = write(
          'ask/shared-console.mts',
          [
            `import { run } from ${runTs}`,
            `import fs from 'node:fs'`,
            `const [log] = process.argv.slice(2)`,
            `process.on('SIGINT', () => fs.appendFileSync(log, 'parent got Ctrl+C\\n'))`,
            `const child = ${JSON.stringify(`${onAsk('require("fs").appendFileSync(process.argv[1], "child got Ctrl+C\\n"); process.exit(0)')}\nrequire("fs").appendFileSync(process.argv[1], "child ready\\n")\nsetTimeout(() => {}, 60000)`)}`,
            `const subprocess = run({ node: child }, [log], { reject: false, stdout: 'inherit' })`,
            `while (!fs.existsSync(log)) await new Promise((resolve) => setTimeout(resolve, 50))`,
            `subprocess.kill()`,
            `const { signal } = await subprocess`,
            `await new Promise((resolve) => setTimeout(resolve, 500))`,
            `fs.appendFileSync(log, 'ended by ' + signal + '\\n')`,
            `process.exit(0)`,
          ].join('\n')
        )
        const log = path.join(base, 'ask', 'shared-console.log')
        await run({ file: harness }, [log], { timeout: 30_000 })
        expect(fs.readFileSync(log, 'utf8').trim().split('\n')).toEqual(['child ready', 'ended by SIGTERM'])
      }
    )
  })

  it(
    'should leave a failure that nobody handles unhandled, which ends this process, as execa does',
    { timeout: 30_000 },
    async () => {
      const parent = write(
        'unawaited.mts',
        [
          `import { run } from ${runTs}`,
          `run(process.execPath, ['-e', 'process.exit(3)'])`,
          `setTimeout(() => console.log('swallowed'), 2000)`,
        ].join(String.fromCharCode(10))
      )
      const { exitCode, stdout, stderr } = await run({ file: parent }, [], { reject: false, timeout: 30_000 })
      expect([exitCode, stdout]).toEqual([1, ''])
      expect(stderr).toContain('Command failed with exit code 3')
    }
  )
})
