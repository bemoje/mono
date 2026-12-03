import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import platform from '../internal/platform'
import { runSync } from '../runSync'
import { vi } from 'vitest'

describe(runSync.name, () => {
  afterEach(() => vi.restoreAllMocks())

  it('should run a target with execaSync, and give execa result', () => {
    const { stdout, exitCode } = runSync({ node: 'console.log(process.argv.slice(1).join("|"))' }, ['a b', '"'])
    expect(exitCode).toBe(0)
    expect(stdout).toBe('a b|"')
    expect(runSync({ bash: 'echo "$1"' }, ['a b']).stdout).toBe('a b')
  })

  it('should give the child nothing to read unless asked, and what is asked', () => {
    const reads =
      'let read = ""; process.stdin.on("data", (d) => (read += d)).on("end", () => console.log(`end ${read}`))'
    expect(runSync(process.execPath, ['-e', reads]).stdout).toBe('end ')
    expect(runSync(process.execPath, ['-e', reads], { input: 'typed' }).stdout).toBe('end typed')
  })

  it('should keep this process from ending on Ctrl+C while a child that reads the terminal runs', () => {
    const listeners = process.listenerCount('SIGINT')
    const on = vi.spyOn(process, 'on')
    runSync(process.execPath, ['-e', ''], { stdin: 'inherit' })
    expect(on).toHaveBeenCalledWith('SIGINT', expect.any(Function))
    expect(process.listenerCount('SIGINT')).toBe(listeners)
  })

  it('should throw before the start as run does', () => {
    expect(() => runSync('no-such-program-of-run', [], { reject: false })).toThrow('is not found on the PATH.')
    vi.spyOn(platform, 'isWindows').mockReturnValue(false)
    expect(() => runSync(process.execPath, ['-e', ''], { ctrlC: 'parent' })).toThrow(
      'runSync cannot start a child in a process group of its own'
    )
  })

  it('should throw for onLine, which a run that is waited for cannot keep', () => {
    const options = { onLine: () => {} } as object
    expect(() => runSync(process.execPath, ['-e', ''], options)).toThrow(
      new TypeError('runSync has no onLine: no line can be told before the child has ended. Use run.')
    )
  })
})
