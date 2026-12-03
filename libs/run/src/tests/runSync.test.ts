import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runSync } from '../runSync'
import { vi } from 'vitest'

describe(runSync.name, () => {
  afterEach(() => vi.restoreAllMocks())

  it('should run a target with execaSync, and give execa result', () => {
    const { stdout, exitCode } = runSync({ shell: 'echo hello' })
    expect(exitCode).toBe(0)
    expect(stdout.trim()).toBe('hello')
    expect(runSync(process.execPath, ['-e', 'console.log(process.argv[1])', 'a b']).stdout).toBe('a b')
  })

  it('should give the child nothing to read unless asked, and what is asked', () => {
    const reads =
      'let read = ""; process.stdin.on("data", (d) => (read += d)).on("end", () => console.log(`end ${read}`))'
    expect(runSync(process.execPath, ['-e', reads]).stdout).toBe('end ')
    expect(runSync(process.execPath, ['-e', reads], { input: 'typed' }).stdout).toBe('end typed')
  })

  it('should leave Ctrl+C to a child that reads the terminal while it waits', () => {
    const listeners = process.listenerCount('SIGINT')
    const on = vi.spyOn(process, 'on')
    runSync(process.execPath, ['-e', ''], { stdin: 'inherit' })
    expect(on).toHaveBeenCalledWith('SIGINT', expect.any(Function))
    expect(process.listenerCount('SIGINT')).toBe(listeners)
  })
})
