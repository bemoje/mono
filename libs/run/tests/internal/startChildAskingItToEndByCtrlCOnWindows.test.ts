import { onTestFinished } from 'vitest'
import { ChildProcess } from 'node:child_process'
import type { Options } from 'execa'
import type { ResultPromise } from 'execa'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import cp from 'node:child_process'
import { describe } from 'vitest'
import { execa } from 'execa'
import { expect } from 'vitest'
import fs from 'node:fs'
import { getWindowsJobHelperOfThisProcess } from '../../src/internal/getWindowsJobHelperOfThisProcess'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { platform } from '../../src/internal/platform'
import { startChildAskingItToEndByCtrlCOnWindows } from '../../src/internal/startChildAskingItToEndByCtrlCOnWindows'
import { vi } from 'vitest'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const { helper } = vi.hoisted(() => {
  return {
    helper: {
      ask: vi.fn(() => {
        return true
      }),
    },
  }
})
vi.mock('../../src/internal/getWindowsJobHelperOfThisProcess', () => {
  return {
    getWindowsJobHelperOfThisProcess: vi.fn(() => {
      return helper
    }),
  }
})

const realKill = ChildProcess.prototype.kill
const node = process.execPath
// It exits as told on stdin: `c` with the exit code of Ctrl+C (STATUS_CONTROL_C_EXIT), else 0
const exitsAsTold =
  'process.stdin.on("data", (data) => process.exit(String(data).trim() === "c" ? -1073741510 : 0)); console.log("ready")'
const options: Options = { reject: false, stdin: 'pipe', killDescendants: false, cleanup: false }
const start = (
  startChild = () => {
    return execa(node, ['-e', exitsAsTold], options)
  }
) => {
  return startChildAskingItToEndByCtrlCOnWindows(node, options, startChild, { isMsys: false })
}
const ready = (subprocess: ResultPromise) => {
  return new Promise((resolve) => {
    return subprocess.stdout!.once('data', resolve)
  })
}

describe(startChildAskingItToEndByCtrlCOnWindows.name, () => {
  beforeEach(() => {
    vi.clearAllMocks()
    helper.ask.mockReturnValue(true)
    vi.spyOn(platform, 'isWindows').mockReturnValue(true)
  })
  afterEach(() => {
    return vi.restoreAllMocks()
  })

  it('should start as it is a child off Windows, in the console of this process, detached, run by cmd.exe or a shell, or of msys', () => {
    const startChild = vi.fn(() => {
      expect(ChildProcess.prototype.kill).toBe(realKill)
      return {} as ResultPromise
    })
    const msysDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'msys-'))
    onTestFinished(() => {
      return removeWhenFree(msysDirectory)
    })
    fs.writeFileSync(path.join(msysDirectory, 'msys-2.0.dll'), '')
    const notAsked: [string, Options, boolean][] = [
      [node, { stdout: 'inherit' }, false],
      [node, { stdio: ['ignore', 'pipe', 'pipe', 3] }, false],
      [node, { detached: true }, false],
      [node, { shell: true }, false],
      ['C:\\tools\\a.cmd', {}, false],
      ['C:\\tools\\A.BAT', {}, false],
      ['C:\\Windows\\System32\\CMD.EXE', {}, false],
      ['C:\\Git\\bin\\bash.exe', {}, true],
      [path.join(msysDirectory, 'sleep.exe'), {}, false],
    ]
    for (const [program, given, isMsys] of notAsked) {
      startChildAskingItToEndByCtrlCOnWindows(program, given, startChild, { isMsys })
    }
    vi.mocked(platform.isWindows).mockReturnValue(false)
    startChildAskingItToEndByCtrlCOnWindows(node, {}, startChild, { isMsys: false })
    expect(startChild).toHaveBeenCalledTimes(notAsked.length + 1)
    expect(getWindowsJobHelperOfThisProcess).not.toHaveBeenCalled()
  })

  describe.runIf(process.platform === 'win32')('with the kill that execa binds while it starts the child', () => {
    it(
      'should ask for SIGINT and SIGTERM of a running child, and tell an exit by Ctrl+C as the first signal asked',
      { timeout: 30_000 },
      async () => {
        const startedAt = Date.now()
        const subprocess = start()
        expect(ChildProcess.prototype.kill).toBe(realKill)
        await ready(subprocess)
        expect([subprocess.kill(), subprocess.kill('SIGINT')]).toEqual([true, true])
        expect(helper.ask).toHaveBeenCalledTimes(2)
        expect(helper.ask).toHaveBeenCalledWith(subprocess.pid, expect.any(Number))
        expect(vi.mocked(helper.ask).mock.calls[0]).toSatisfy(([, askedAt]: number[]) => {
          return askedAt >= startedAt && askedAt <= Date.now()
        })
        await new Promise((resolve) => {
          return setTimeout(resolve, 300)
        })
        expect([subprocess.nodeChildProcess.exitCode, subprocess.nodeChildProcess.killed]).toEqual([null, true])
        subprocess.stdin!.write('c\n')
        const result = await subprocess
        expect([result.signal, result.isTerminated, result.exitCode]).toEqual(['SIGTERM', true, undefined])
        expect(subprocess.nodeChildProcess.signalCode).toBe('SIGTERM')
        expect(subprocess.kill()).toBe(false)
        expect(helper.ask).toHaveBeenCalledTimes(2)
      }
    )

    it('should tell an exit with another code after an ask, and one by Ctrl+C that was not asked, as they are', async () => {
      const answered = start()
      const notAsked = start()
      await Promise.all([ready(answered), ready(notAsked)])
      answered.kill()
      answered.stdin!.write('0\n')
      notAsked.stdin!.write('c\n')
      expect(await answered).toMatchObject({ exitCode: 0, failed: false, isTerminated: false })
      expect(await notAsked).toMatchObject({ exitCode: 3_221_225_786, isTerminated: false })
    })

    it('should end the child at once for another signal, and while the helper cannot ask', async () => {
      const forced = start()
      const notReady = start()
      await Promise.all([ready(forced), ready(notReady)])
      forced.kill('SIGKILL')
      helper.ask.mockReturnValue(false)
      notReady.kill()
      expect(await forced).toMatchObject({ signal: 'SIGKILL' })
      expect(await notReady).toMatchObject({ signal: 'SIGTERM', isTerminated: true })
      expect(helper.ask).toHaveBeenCalledOnce()
    })

    it('should end at once another child that is ended while it starts, and put the kill back when the start throws', async () => {
      let other: cp.ChildProcess | undefined
      const subprocess = start(() => {
        other = cp.spawn(node, ['-e', 'setTimeout(() => {}, 60000)'], { windowsHide: true, stdio: 'ignore' })
        other.kill()
        return execa(node, ['-e', ''], options)
      })
      const otherExit = new Promise((resolve) => {
        return other!.once('exit', (_code, signal) => {
          return resolve(signal)
        })
      })
      expect(await otherExit).toBe('SIGTERM')
      await subprocess
      expect(helper.ask).not.toHaveBeenCalled()
      expect(() => {
        return start(() => {
          throw new Error('no start')
        })
      }).toThrow('no start')
      expect(ChildProcess.prototype.kill).toBe(realKill)
    })
  })
})
