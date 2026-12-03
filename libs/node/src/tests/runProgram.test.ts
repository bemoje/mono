import { ProgramError } from '../ProgramError'
import { afterAll } from 'vitest'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { execa } from 'execa'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import platform from '../internal/platform'
import { runProgram } from '../runProgram'
import { vi } from 'vitest'

vi.mock('execa', async (importOriginal) => {
  const original = await importOriginal<typeof import('execa')>()
  return { ...original, execa: vi.fn(original.execa) }
})

const isWindows = process.platform === 'win32'
const node = (script: string, options: Parameters<typeof runProgram>[2] = {}) =>
  runProgram(process.execPath, ['-e', script], options)

const tempDirs: string[] = []
const tempDir = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'runProgram-'))
  tempDirs.push(dir)
  return dir
}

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

/** A script that starts a node child that waits a minute, hidden, and prints the child's id. */
const startsChild = (childOptions = '{ stdio: "ignore", windowsHide: true }') =>
  [
    'const cp = require("child_process")',
    `const child = cp.spawn(process.execPath, ["-e", "setTimeout(() => {}, 60000)"], ${childOptions})`,
    'console.log(child.pid)',
  ].join('\n')

describe(runProgram.name, () => {
  afterEach(() => vi.restoreAllMocks())
  afterAll(() => tempDirs.forEach((dir) => fs.rmSync(dir, { recursive: true, force: true })))

  it('should capture what the program writes, and give its exit code', async () => {
    const result = await node(
      'process.stdout.write("one\\ntwo\\n"); process.stderr.write("oops\\n"); process.exitCode = 3'
    )
    expect(result).toMatchObject({ exitCode: 3, stdout: 'one\ntwo\n', stderr: 'oops\n', canceled: false })
    expect(result.output).toContain('oops\n')
    expect(result.output).toContain('one\ntwo\n')
    expect(result.timedOut).toBe(false)
    expect(result.endedBySignal).toBeUndefined()
  })

  it('should give the output of both streams in the order it came', async () => {
    const { output } = await node(
      'process.stdout.write("1\\n"); setTimeout(() => process.stderr.write("2\\n"), 50); setTimeout(() => process.stdout.write("3\\n"), 100)'
    )
    expect(output).toBe('1\n2\n3\n')
  })

  it('should tell each line as it comes, of both streams, also a last one without a newline', async () => {
    const lines: string[] = []
    const { stdout } = await node('console.log("a\\r\\nb"); console.error("c"); process.stdout.write("d")', {
      onLine: (line, stream) => lines.push(`${stream}: ${line}`),
    })
    expect(lines.filter((line) => line.startsWith('stdout'))).toEqual(['stdout: a', 'stdout: b', 'stdout: d'])
    expect(lines.filter((line) => line.startsWith('stderr'))).toEqual(['stderr: c'])
    expect(stdout).toBe('a\r\nb\nd')
  })

  it('should run in the given directory, with the given variables added to the environment', async () => {
    const dir = fs.realpathSync(tempDir())
    const { stdout } = await node('console.log(process.cwd(), process.env.RUN_PROGRAM_TEST, !!process.env.PATH)', {
      cwd: dir,
      env: { RUN_PROGRAM_TEST: 'yes' },
    })
    expect(stdout.trim().toLowerCase()).toBe(`${dir} yes true`.toLowerCase())
  })

  it('should leave out a variable that is set to undefined', async () => {
    process.env.RUN_PROGRAM_GONE = 'here'
    try {
      const { stdout } = await node('console.log(String(process.env.RUN_PROGRAM_GONE))', {
        env: { RUN_PROGRAM_GONE: undefined },
      })
      expect(stdout.trim()).toBe('undefined')
    } finally {
      delete process.env.RUN_PROGRAM_GONE
    }
  })

  it('should give it the input to read', async () => {
    const { stdout } = await node('process.stdin.pipe(process.stdout)', { input: 'line one\nline two' })
    expect(stdout).toBe('line one\nline two')
  })

  it('should give it nothing to read when there is no input', async () => {
    const { stdout } = await node('process.stdin.on("data", () => {}).on("end", () => console.log("end"))')
    expect(stdout.trim()).toBe('end')
  })

  it('should drop what it writes when the output is ignored', async () => {
    expect(await node('console.log("x"); console.error("y")', { stdio: 'ignore' })).toMatchObject({
      exitCode: 0,
      output: '',
      stdout: '',
      stderr: '',
    })
  })

  it('should leave the output to the terminal when it inherits it, and leave Ctrl+C to the program', async () => {
    const listeners = process.listenerCount('SIGINT')
    const running = node('setTimeout(() => {}, 200)', { stdio: 'inherit' })
    expect(process.listenerCount('SIGINT')).toBe(listeners + 1)
    process.emit('SIGINT')
    expect(await running).toMatchObject({ exitCode: 0, stdout: '', stderr: '', output: '' })
    expect(process.listenerCount('SIGINT')).toBe(listeners)
  })

  describe('arguments', () => {
    const tricky = [
      'a b',
      'say "hi"',
      "it's",
      'this & that',
      '100%',
      '%PATH%',
      'up^caret',
      'a|b',
      '<in>',
      '',
      'end\\',
    ]

    it('should reach the program as they are', async () => {
      const { stdout } = await node('console.log(JSON.stringify(process.argv.slice(1)))', {})
      expect(JSON.parse(stdout)).toEqual([])
      const result = await runProgram(process.execPath, [
        '-e',
        'console.log(JSON.stringify(process.argv.slice(1)))',
        ...tricky,
      ])
      expect(JSON.parse(result.stdout)).toEqual(tricky)
    })

    it('should reach the program as they are through a script of the shell (a .cmd file on Windows)', async () => {
      const dir = tempDir()
      fs.writeFileSync(path.join(dir, 'args.js'), 'console.log(JSON.stringify(process.argv.slice(2)))\n')
      const script = isWindows ? path.join(dir, 'print args.cmd') : path.join(dir, 'print args')
      fs.writeFileSync(
        script,
        isWindows
          ? `@"${process.execPath}" "%~dp0args.js" %*\r\n`
          : `#!/bin/sh\nexec "${process.execPath}" "$(dirname "$0")/args.js" "$@"\n`,
        { mode: 0o755 }
      )
      const { stdout, exitCode } = await runProgram(script, tricky)
      expect(exitCode).toBe(0)
      expect(JSON.parse(stdout)).toEqual(tricky)
      // By its name, on the PATH
      const byName = await runProgram('print args', ['x y'], {
        env: { PATH: `${dir}${path.delimiter}${process.env.PATH}` },
      })
      expect(JSON.parse(byName.stdout)).toEqual(['x y'])
    })
  })

  describe('failure', () => {
    it('should give an exit code that is not 0 as a result', async () => {
      expect((await node('process.exitCode = 4')).exitCode).toBe(4)
    })

    it('should throw a ProgramError with the output when asked to', async () => {
      const running = node('console.error("it broke"); process.exitCode = 4', { throwOnFailure: true })
      await expect(running).rejects.toThrow(ProgramError)
      await expect(running).rejects.toThrow(/-e .* failed with exit code 4:\nit broke/)
    })

    it('should not throw when asked to and the program succeeds', async () => {
      expect((await node('console.log("fine")', { throwOnFailure: true })).stdout).toBe('fine\n')
    })

    it('should reject when there is no such program', async () => {
      await expect(runProgram('a-program-that-does-not-exist-anywhere', [])).rejects.toMatchObject({
        code: 'ENOENT',
      })
      await expect(runProgram('./not-here/either', [])).rejects.toThrow('ENOENT')
    })
  })

  describe('signal', () => {
    it('should end the program when the signal is aborted, and resolve as canceled', async () => {
      const controller = new AbortController()
      const started = Date.now()
      const result = await node('console.log("up"); setTimeout(() => {}, 60000)', {
        signal: controller.signal,
        onLine: () => controller.abort(),
      })
      expect(result.exitCode).not.toBe(0)
      expect(result).toMatchObject({ canceled: true, timedOut: false })
      expect(Date.now() - started).toBeLessThan(20000)
    })

    it('should throw a ProgramError for a canceled program when asked to', async () => {
      const controller = new AbortController()
      const running = node('console.log("up"); setTimeout(() => {}, 60000)', {
        signal: controller.signal,
        onLine: () => controller.abort(),
        throwOnFailure: true,
      })
      await expect(running).rejects.toThrow(/was canceled/)
    })

    it('should not start the program when the signal is aborted already', async () => {
      vi.mocked(execa).mockClear()
      const result = await runProgram('anything', [], { signal: AbortSignal.abort() })
      expect(result).toEqual({
        exitCode: 1,
        stdout: '',
        stderr: '',
        output: '',
        canceled: true,
        timedOut: false,
        endedBySignal: undefined,
      })
      expect(execa).not.toHaveBeenCalled()
      await expect(
        runProgram('anything', [], { signal: AbortSignal.abort(), throwOnFailure: true })
      ).rejects.toThrow('anything was canceled')
    })

    it('should leave the program alone when the signal is not aborted, and stop listening to it', async () => {
      const controller = new AbortController()
      expect((await node('process.exitCode = 4', { signal: controller.signal })).exitCode).toBe(4)
      controller.abort()
    })

    it('should give the first reason that it was ended, when a timeout follows', async () => {
      const controller = new AbortController()
      const running = node('setTimeout(() => {}, 60000)', { signal: controller.signal, timeoutMs: 1 })
      controller.abort()
      expect(await running).toMatchObject({ canceled: true, timedOut: false })
    })

    it('should end a program that does not end when asked, after the grace period', async () => {
      const controller = new AbortController()
      const started = Date.now()
      const result = await node(
        'process.on("SIGTERM", () => {}); console.log("up"); setTimeout(() => {}, 60000)',
        {
          signal: controller.signal,
          onLine: () => controller.abort(),
          graceMs: 300,
        }
      )
      expect(result.canceled).toBe(true)
      expect(result.exitCode).not.toBe(0)
      expect(Date.now() - started).toBeLessThan(20000)
    })

    it('should end the processes that the program started too', async () => {
      const controller = new AbortController()
      let grandchild = 0
      await node(`${startsChild()}\nsetTimeout(() => {}, 60000)`, {
        signal: controller.signal,
        onLine: (line) => {
          grandchild = Number(line)
          controller.abort()
        },
      })
      expect(grandchild).toBeGreaterThan(0)
      expect(await waitUntilGone([grandchild])).toEqual([])
    }, 20000)

    it('should end the processes that a script of the shell started (a .cmd file on Windows)', async () => {
      const dir = tempDir()
      fs.writeFileSync(path.join(dir, 'tree.js'), `${startsChild()}\nsetTimeout(() => {}, 60000)\n`)
      const script = isWindows ? path.join(dir, 'tree.cmd') : path.join(dir, 'tree')
      fs.writeFileSync(
        script,
        isWindows
          ? `@"${process.execPath}" "%~dp0tree.js"\r\n`
          : `#!/bin/sh\n"${process.execPath}" "$(dirname "$0")/tree.js"\n`,
        { mode: 0o755 }
      )
      const controller = new AbortController()
      let grandchild = 0
      await runProgram(script, [], {
        signal: controller.signal,
        onLine: (line) => {
          grandchild = Number(line)
          controller.abort()
        },
      })
      expect(grandchild).toBeGreaterThan(0)
      expect(await waitUntilGone([grandchild])).toEqual([])
    }, 20000)

    it('should end the whole chain that yarn starts: yarn, the node it runs, and the child of that node', async () => {
      // `yarn node <file>` as the gates run yarn: started by name (on Windows the yarn of the PATH is a .cmd file, so
      // cmd.exe is in the chain too), yarn's own node, then the node it starts for the file, then that one's child
      const dir = tempDir()
      const file = path.join(dir, 'chain.cjs')
      const printsIds = startsChild().replace(
        'console.log(child.pid)',
        'console.log(process.ppid, process.pid, child.pid)'
      )
      fs.writeFileSync(file, `${printsIds}\nsetTimeout(() => {}, 60000)\n`)
      const controller = new AbortController()
      let pids: number[] = []
      const result = await runProgram('yarn', ['node', file], {
        signal: controller.signal,
        onLine: (line) => {
          const ids = line.trim().split(' ').map(Number)
          if (ids.length === 3 && ids.every((id) => id > 0)) {
            pids = ids
            controller.abort()
          }
        },
      })
      expect(result.canceled).toBe(true)
      expect(pids).toHaveLength(3)
      expect(await waitUntilGone(pids)).toEqual([])
    }, 60000)

    it.runIf(isWindows)(
      'should end what a program that has exited left running and holding its output, on Windows',
      async () => {
        const controller = new AbortController()
        let grandchild = 0
        // The grandchild is detached, so it does not end with the child, and it holds the output of the child
        const script = `${startsChild('{ stdio: ["ignore", "inherit", "inherit"], detached: true, windowsHide: true }')}\nsetTimeout(() => process.exit(0), 300)`
        const running = node(script, {
          signal: controller.signal,
          onLine: (line) => (grandchild = Number(line)),
        })
        await new Promise((resolve) => setTimeout(resolve, 1500))
        expect(isAlive(grandchild)).toBe(true)
        controller.abort()
        const result = await running
        expect(result.canceled).toBe(true)
        expect(await waitUntilGone([grandchild])).toEqual([])
      },
      30000
    )

    it('should end the program alone, and let it keep the terminal, where inherited output keeps its group', async () => {
      vi.spyOn(platform, 'isWindows').mockReturnValue(false)
      vi.mocked(execa).mockClear()
      const controller = new AbortController()
      const running = node('setTimeout(() => {}, 60000)', { signal: controller.signal, stdio: 'inherit' })
      setTimeout(() => controller.abort(), 300)
      expect((await running).canceled).toBe(true)
      expect((vi.mocked(execa).mock.calls[0] as unknown[])[2]).toMatchObject({
        killDescendants: false,
        cleanup: true,
      })
    })
  })

  describe('timeoutMs', () => {
    it('should end a program that runs too long, and resolve as timed out', async () => {
      const started = Date.now()
      const result = await node('setTimeout(() => {}, 60000)', { timeoutMs: 300 })
      expect(result).toMatchObject({ timedOut: true, canceled: false })
      expect(result.exitCode).not.toBe(0)
      expect(Date.now() - started).toBeLessThan(20000)
      await expect(node('setTimeout(() => {}, 60000)', { timeoutMs: 300, throwOnFailure: true })).rejects.toThrow(
        /timed out/
      )
    })

    it('should leave a program alone that ends in time', async () => {
      expect(await node('process.exitCode = 2', { timeoutMs: 20000 })).toMatchObject({
        exitCode: 2,
        timedOut: false,
      })
    })
  })

  describe('detached', () => {
    it('should run on its own and still give its result', async () => {
      const exitListeners = process.listenerCount('exit')
      const running = node('setTimeout(() => process.exitCode = 2, 100)', { detached: true, stdio: 'ignore' })
      expect(process.listenerCount('exit')).toBe(exitListeners)
      expect((await running).exitCode).toBe(2)
    })
  })

  describe('when this process ends', () => {
    it('should be ready to end the program, and stop being so when it has ended', async () => {
      const exitListeners = process.listenerCount('exit')
      const running = node('setTimeout(() => {}, 100)')
      expect(process.listenerCount('exit')).toBeGreaterThanOrEqual(exitListeners + (isWindows ? 1 : 0))
      await running
      expect(process.listenerCount('exit')).toBe(exitListeners)
    })

    it('should end the program and what it started, through a script of the shell', async () => {
      const dir = tempDir()
      fs.writeFileSync(
        path.join(dir, 'tree.js'),
        `${startsChild().replace('console.log(child.pid)', 'console.log(process.pid, child.pid)')}\nsetTimeout(() => {}, 60000)\n`
      )
      const script = isWindows ? path.join(dir, 'tree.cmd') : path.join(dir, 'tree')
      fs.writeFileSync(
        script,
        isWindows
          ? `@"${process.execPath}" "%~dp0tree.js"\r\n`
          : `#!/bin/sh\n"${process.execPath}" "$(dirname "$0")/tree.js"\n`,
        { mode: 0o755 }
      )
      // A parent that starts the script with runProgram, prints the ids, and ends while the tree runs
      const parent = path.join(dir, 'parent.mts')
      fs.writeFileSync(
        parent,
        [
          `import { runProgram } from ${JSON.stringify(new URL('../runProgram.ts', import.meta.url).href)}`,
          `void runProgram(${JSON.stringify(script)}, [], {`,
          '  onLine: (line) => {',
          '    console.log(line)',
          '    process.exit(0)',
          '  },',
          '})',
        ].join('\n')
      )
      const { runTs } = await import('../runTs')
      const { stdout, exitCode } = await runTs(parent, [], { cwd: process.cwd(), timeoutMs: 30000 })
      expect(exitCode).toBe(0)
      const pids = stdout.trim().split(' ').map(Number)
      expect(pids).toHaveLength(2)
      expect(await waitUntilGone(pids)).toEqual([])
    }, 40000)
  })

  describe('hidden', () => {
    it('should start every program hidden, whatever its options', async () => {
      vi.mocked(execa).mockClear()
      await node('', {})
      await node('', { stdio: 'inherit' })
      await node('', { stdio: 'ignore', detached: true })
      await node('', { input: 'x', onLine: () => {} })
      expect(
        vi.mocked(execa).mock.calls.map((call) => ((call as unknown[])[2] as { windowsHide: boolean }).windowsHide)
      ).toEqual([true, true, true, true])
    })
  })
})
