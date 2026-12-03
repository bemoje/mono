import { ProgramError } from '../ProgramError'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { execaSync } from 'execa'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { runProgramSync } from '../runProgramSync'
import { vi } from 'vitest'

vi.mock('execa', async (importOriginal) => {
  const original = await importOriginal<typeof import('execa')>()
  return { ...original, execaSync: vi.fn(original.execaSync) }
})

const node = (script: string, options: Parameters<typeof runProgramSync>[2] = {}) =>
  runProgramSync(process.execPath, ['-e', script], options)

describe(runProgramSync.name, () => {
  afterEach(() => vi.restoreAllMocks())

  it('should capture what the program writes, stdout then stderr, and give its exit code', () => {
    const result = node(
      'process.stderr.write("oops\\n"); setTimeout(() => process.stdout.write("one\\ntwo\\n"), 50); process.exitCode = 3'
    )
    expect(result).toEqual({
      exitCode: 3,
      stdout: 'one\ntwo\n',
      stderr: 'oops\n',
      output: 'one\ntwo\noops\n',
      canceled: false,
      timedOut: false,
      endedBySignal: undefined,
    })
  })

  it('should run in the given directory, with the given variables added, and the given input', () => {
    const dir = fs.realpathSync(os.tmpdir())
    const { stdout } = node(
      'process.stdin.on("data", (d) => console.log(process.cwd(), process.env.RUN_PROGRAM_SYNC_TEST, String(d)))',
      { cwd: dir, env: { RUN_PROGRAM_SYNC_TEST: 'yes' }, input: 'typed' }
    )
    expect(stdout.trim().toLowerCase()).toBe(`${dir} yes typed`.toLowerCase())
  })

  it('should give each argument as it is', () => {
    const args = ['a b', 'say "hi"', 'this & that', '100%', '', 'end\\']
    const { stdout } = runProgramSync(process.execPath, [
      '-e',
      'console.log(JSON.stringify(process.argv.slice(1)))',
      ...args,
    ])
    expect(JSON.parse(stdout)).toEqual(args)
  })

  it('should drop the output when it is ignored', () => {
    expect(node('console.log("x")', { stdio: 'ignore' })).toMatchObject({ exitCode: 0, output: '' })
  })

  it('should leave the output to the terminal when it inherits it, and leave Ctrl+C to the program meanwhile', () => {
    const listeners = process.listenerCount('SIGINT')
    const on = vi.spyOn(process, 'on')
    expect(node('process.exitCode = 0', { stdio: 'inherit' })).toMatchObject({ exitCode: 0, output: '' })
    expect(on).toHaveBeenCalledWith('SIGINT', expect.any(Function))
    expect(process.listenerCount('SIGINT')).toBe(listeners)
    // It does nothing: what Ctrl+C ends is the program's to decide
    const leaveSigintToChild = on.mock.calls.find(([event]) => event === 'SIGINT')![1] as () => void
    expect(leaveSigintToChild()).toBeUndefined()
  })

  it('should throw a ProgramError with the output when asked to, and the program fails', () => {
    expect(() => node('console.error("it broke"); process.exitCode = 2', { throwOnFailure: true })).toThrow(
      ProgramError
    )
    expect(() => node('console.error("it broke"); process.exitCode = 2', { throwOnFailure: true })).toThrow(
      /failed with exit code 2:\nit broke/
    )
    expect(node('', { throwOnFailure: true }).exitCode).toBe(0)
  })

  it('should throw when there is no such program', () => {
    expect(() => runProgramSync('a-program-that-does-not-exist-anywhere')).toThrow('ENOENT')
  })

  it('should run a script of the shell with each argument as it is (a .cmd file on Windows)', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'runProgramSync-'))
    try {
      fs.writeFileSync(path.join(dir, 'args.js'), 'console.log(JSON.stringify(process.argv.slice(2)))\n')
      const isWindows = process.platform === 'win32'
      const script = path.join(dir, isWindows ? 'args.cmd' : 'args')
      fs.writeFileSync(
        script,
        isWindows
          ? `@"${process.execPath}" "%~dp0args.js" %*\r\n`
          : `#!/bin/sh\nexec "${process.execPath}" "$(dirname "$0")/args.js" "$@"\n`,
        { mode: 0o755 }
      )
      expect(JSON.parse(runProgramSync(script, ['x & y', '%PATH%']).stdout)).toEqual(['x & y', '%PATH%'])
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })

  it('should start every program hidden, whatever its options', () => {
    vi.mocked(execaSync).mockClear()
    node('', {})
    node('', { stdio: 'inherit' })
    node('', { stdio: 'ignore', input: 'x' })
    expect(
      vi
        .mocked(execaSync)
        .mock.calls.map((call) => ((call as unknown[])[2] as { windowsHide: boolean }).windowsHide)
    ).toEqual([true, true, true])
  })
})
