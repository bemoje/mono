import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import platform from '../internal/platform'
import { runSync } from '../runSync'
import { vi } from 'vitest'

const isWindows = process.platform === 'win32'

describe(runSync.name, () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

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

  it('should look for a program on the PATH only, never in cwd, as run does', () => {
    const base = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'run-sync-')))
    const name = 'own-tool-of-run-sync'
    for (const [folder, says] of [
      ['cwd', 'cwd'],
      ['bin', 'path'],
    ]) {
      fs.mkdirSync(path.join(base, folder))
      if (isWindows) {
        fs.writeFileSync(path.join(base, folder, `${name}.cmd`), `@echo ${says}\r\n`)
      } else {
        fs.writeFileSync(path.join(base, folder, name), `#!/bin/sh\necho ${says}\n`, { mode: 0o755 })
      }
    }
    const cwd = path.join(base, 'cwd')
    const env = { PATH: `${path.join(base, 'bin')}${path.delimiter}${process.env.PATH}` }
    for (const value of isWindows ? [undefined, '1'] : [undefined]) {
      vi.stubEnv('NoDefaultCurrentDirectoryInExePath', value)
      expect(() => runSync(name, [], { cwd })).toThrow(`The program ${name} is not found on the PATH.`)
      expect(runSync(name, [], { cwd, env }).stdout).toBe('path')
    }
    fs.rmSync(base, { recursive: true, force: true })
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
