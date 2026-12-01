import { EventEmitter } from 'node:events'
import { afterEach } from 'vitest'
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
})
