import { EventEmitter } from 'node:events'
import { afterEach } from 'vitest'
import cp from 'node:child_process'
import crossSpawn from 'cross-spawn'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runChild } from './runChild'
import { vi } from 'vitest'

const node = (script: string, options: Parameters<typeof runChild>[2] = {}) =>
  runChild(process.execPath, ['-e', script], options)

describe(runChild.name, () => {
  afterEach(() => vi.restoreAllMocks())

  it('should capture what the child writes, and give its exit code', async () => {
    const result = await node(
      'process.stdout.write("one\\ntwo\\n"); process.stderr.write("oops\\n"); process.exitCode = 3'
    )
    expect(result.exitCode).toBe(3)
    expect(result.stdout).toBe('one\ntwo\n')
    expect(result.stderr).toBe('oops\n')
    expect(result.output).toContain('oops\n')
    expect(result.output).toContain('one\ntwo\n')
  })

  it('should tell each line as it comes, of both streams, also a last one without a newline', async () => {
    const lines: string[] = []
    await node('console.log("a\\r\\nb"); console.error("c"); process.stdout.write("d")', {
      onLine: (line, stream) => lines.push(`${stream}: ${line}`),
    })
    expect(lines.filter((line) => line.startsWith('stdout'))).toEqual(['stdout: a', 'stdout: b', 'stdout: d'])
    expect(lines.filter((line) => line.startsWith('stderr'))).toEqual(['stderr: c'])
  })

  it('should run in the given directory with the given environment', async () => {
    const { stdout } = await node('console.log(process.cwd(), process.env.RUN_CHILD_TEST)', {
      cwd: process.execPath.replace(/[\\/][^\\/]+$/, ''),
      env: { ...process.env, RUN_CHILD_TEST: 'yes' },
    })
    expect(stdout.trim().toLowerCase()).toBe(`${process.execPath.replace(/[\\/][^\\/]+$/, '')} yes`.toLowerCase())
  })

  it('should leave the output to the terminal when it inherits it, and leave Ctrl+C to the child', async () => {
    const listeners = process.listenerCount('SIGINT')
    const running = node('setTimeout(() => {}, 200)', { stdio: 'inherit' })
    expect(process.listenerCount('SIGINT')).toBe(listeners + 1)
    process.emit('SIGINT')
    expect(await running).toEqual({ exitCode: 0, stdout: '', stderr: '', output: '' })
    expect(process.listenerCount('SIGINT')).toBe(listeners)
  })

  it('should give 1 for a child that was ended by a signal', async () => {
    const child = Object.assign(new EventEmitter(), { stdout: null, stderr: null })
    vi.spyOn(crossSpawn, 'spawn').mockReturnValue(child as never)
    const running = runChild('anything', [])
    child.emit('close', null, 'SIGTERM')
    expect((await running).exitCode).toBe(1)
  })

  it('should reject when the child cannot be started', async () => {
    await expect(runChild('a-command-that-does-not-exist-anywhere', [])).rejects.toThrow('ENOENT')
  })

  describe('signal', () => {
    it('should end the child when the signal is aborted, and resolve with an exit code that is not 0', async () => {
      const controller = new AbortController()
      const started = Date.now()
      const running = node('console.log("up"); setTimeout(() => {}, 60000)', {
        signal: controller.signal,
        onLine: () => controller.abort(),
      })
      const { exitCode } = await running
      expect(exitCode).not.toBe(0)
      expect(Date.now() - started).toBeLessThan(20000)
    })

    it('should not start the child when the signal is aborted already', async () => {
      const spawn = vi.spyOn(crossSpawn, 'spawn')
      const result = await runChild('anything', [], { signal: AbortSignal.abort() })
      expect(result).toEqual({ exitCode: 1, stdout: '', stderr: '', output: '' })
      expect(spawn).not.toHaveBeenCalled()
    })

    it('should leave the child alone when the signal is not aborted', async () => {
      const controller = new AbortController()
      expect((await node('process.exitCode = 4', { signal: controller.signal })).exitCode).toBe(4)
      controller.abort()
    })

    describe('with a child that is not started for real', () => {
      const fakeChild = (state: { exitCode?: number | null } = {}) =>
        Object.assign(new EventEmitter(), {
          pid: 1234,
          exitCode: state.exitCode ?? null,
          signalCode: null,
          stdout: null,
          stderr: null,
          kill: vi.fn(),
        })
      const platform = Object.getOwnPropertyDescriptor(process, 'platform')!
      afterEach(() => Object.defineProperty(process, 'platform', platform))
      const onPlatform = (name: string) => Object.defineProperty(process, 'platform', { ...platform, value: name })

      it('should end nothing when the child has ended already', async () => {
        const child = fakeChild({ exitCode: 0 })
        vi.spyOn(crossSpawn, 'spawn').mockReturnValue(child as never)
        const taskkill = vi.spyOn(cp, 'spawn')
        const controller = new AbortController()
        const running = runChild('anything', [], { signal: controller.signal })
        controller.abort()
        child.emit('close', 0)
        await running
        expect(taskkill).not.toHaveBeenCalled()
        expect(child.kill).not.toHaveBeenCalled()
      })

      it('should end the child with SIGTERM where it is not Windows', async () => {
        onPlatform('linux')
        const child = fakeChild()
        vi.spyOn(crossSpawn, 'spawn').mockReturnValue(child as never)
        const controller = new AbortController()
        const running = runChild('anything', [], { signal: controller.signal })
        controller.abort()
        child.emit('close', null)
        expect((await running).exitCode).toBe(1)
        expect(child.kill).toHaveBeenCalledWith('SIGTERM')
      })

      it('should end the child itself on Windows when taskkill cannot be started', async () => {
        onPlatform('win32')
        const child = fakeChild()
        vi.spyOn(crossSpawn, 'spawn').mockReturnValue(child as never)
        const taskkill = new EventEmitter()
        vi.spyOn(cp, 'spawn').mockReturnValue(taskkill as never)
        const controller = new AbortController()
        const running = runChild('anything', [], { signal: controller.signal })
        controller.abort()
        expect(cp.spawn).toHaveBeenCalledWith('taskkill', ['/pid', '1234', '/T', '/F'], {
          stdio: 'ignore',
          windowsHide: true,
        })
        taskkill.emit('error', new Error('ENOENT'))
        child.emit('close', null)
        await running
        expect(child.kill).toHaveBeenCalledWith()
      })
    })

    it.runIf(process.platform === 'win32')(
      'should end the processes that the child started too, on Windows',
      async () => {
        const controller = new AbortController()
        let grandchild = 0
        await node(
          [
            'const cp = require("child_process")',
            'const child = cp.spawn(process.execPath, ["-e", "setTimeout(() => {}, 60000)"], { stdio: "ignore" })',
            'console.log(child.pid)',
            'setTimeout(() => {}, 60000)',
          ].join('\n'),
          {
            signal: controller.signal,
            onLine: (line) => {
              grandchild = Number(line)
              controller.abort()
            },
          }
        )
        const isAlive = () => {
          try {
            process.kill(grandchild, 0)
            return true
          } catch {
            return false
          }
        }
        for (let tries = 0; isAlive() && tries < 50; tries++) {
          await new Promise((resolve) => setTimeout(resolve, 100))
        }
        expect(grandchild).toBeGreaterThan(0)
        expect(isAlive()).toBe(false)
      },
      20000
    )
  })
})
