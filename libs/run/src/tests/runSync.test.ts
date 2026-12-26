import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { runBashCommandSync } from '../runBashCommandSync'
import { runCmdCommandSync } from '../runCmdCommandSync'
import { runFileSync } from '../runFileSync'
import { runNodeCommandSync } from '../runNodeCommandSync'
import { runProgramSync } from '../runProgramSync'
import { vi } from 'vitest'

const isWindows = process.platform === 'win32'

/** Only for a child that never ends: a busy machine takes seconds to start one, and a test starts several. */
const CHILDREN_LIMIT_MS = 120_000

describe('the synchronous functions of run', { timeout: CHILDREN_LIMIT_MS }, () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllEnvs()
  })

  it('should run a target with execaSync, and give execa result', () => {
    const { stdout, exitCode } = runNodeCommandSync('console.log(process.argv.slice(1).join("|"))', ['a b', '"'])
    expect(exitCode).toBe(0)
    expect(stdout).toBe('a b|"')
    expect(runBashCommandSync('echo "$1"', ['a b']).stdout).toBe('a b')
  })

  it('should give the child nothing to read unless asked, and what is asked', () => {
    const reads =
      'let read = ""; process.stdin.on("data", (d) => (read += d)).on("end", () => console.log(`end ${read}`))'
    expect(runProgramSync(process.execPath, ['-e', reads]).stdout).toBe('end ')
    expect(runProgramSync(process.execPath, ['-e', reads], { input: 'typed' }).stdout).toBe('end typed')
  })

  it('should keep this process from ending on Ctrl+C while a child that reads the terminal runs', () => {
    const listeners = process.listenerCount('SIGINT')
    const on = vi.spyOn(process, 'on')
    runProgramSync(process.execPath, ['-e', ''], { stdin: 'inherit' })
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
      expect(() => {
        return runProgramSync(name, [], { cwd })
      }).toThrow(`The program ${name} is not found on the PATH.`)
      expect(runProgramSync(name, [], { cwd, env }).stdout).toBe('path')
    }
    fs.rmSync(base, { recursive: true, force: true })
  })

  it('should throw before the start as run does, and for ctrlC: parent, the same on every system', () => {
    expect(() => {
      return runProgramSync('no-such-program-of-run', [], { reject: false })
    }).toThrow('is not found on the PATH.')
    // Not typed: the types of every synchronous function but runCmdCommandSync leave it out
    expect(() => {
      return runProgramSync(process.execPath, ['-e', ''], { ctrlC: 'parent' } as object)
    }).toThrow(
      "ctrlC: 'parent' cannot be kept: a synchronous run starts the child in the process group of this process"
    )
  })

  it.runIf(isWindows)(
    'should keep on Windows a console of its own for cmd code, where its output is UTF-8, unless asked to share',
    () => {
      expect(runCmdCommandSync('echo æøå €', { ctrlC: 'parent' }).stdout).toBe('æøå €')
      expect(runCmdCommandSync('echo æøå €').stdout).toBe('æøå €')
      // Shared: no chcp, which would change the code page of this console
      const codePage = () => {
        return runCmdCommandSync('chcp', { ctrlC: 'both' }).stdout
      }
      const before = codePage()
      expect(runCmdCommandSync('echo "a & b" %OS% 100%', { ctrlC: 'child' }).stdout).toBe(
        '"a & b" Windows_NT 100%'
      )
      expect(codePage()).toBe(before)
      const base = fs.mkdtempSync(path.join(os.tmpdir(), 'run-sync-'))
      fs.writeFileSync(path.join(base, 'echo.cmd'), '@echo off\r\necho %1\r\n')
      expect(runFileSync(path.join(base, 'echo.cmd'), ['a & b']).stdout).toBe('"a & b"')
      fs.rmSync(base, { recursive: true, force: true })
    }
  )

  it('should throw for onLine, which a run that is waited for cannot keep', () => {
    const options = { onLine: () => {} } as object
    expect(() => {
      return runProgramSync(process.execPath, ['-e', ''], options)
    }).toThrow(
      new TypeError(
        'A synchronous run has no onLine: no line can be told before the child has ended. Use the function without Sync.'
      )
    )
  })

  it('should throw for background, as a run that is waited for is not in the background', () => {
    const options = { background: true } as object
    expect(() => {
      return runProgramSync(process.execPath, ['-e', ''], options)
    }).toThrow(
      new TypeError('A synchronous run has no background: it waits for its child. Use the function without Sync.')
    )
  })
})
