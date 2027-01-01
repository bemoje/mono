import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import cp from 'node:child_process'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'
import { runFile } from '../src/runFile'
import { runFileSync } from '../src/runFileSync'
import { runProgram } from '../src/runProgram'
import { runProgramSync } from '../src/runProgramSync'
import { removeWhenFree } from '@bemoje/fs/removeWhenFree'

const SW_SHOWNORMAL = 1
// Its window is off the screen, with no button in the taskbar. It writes whether it is visible, and its pid, and ends
const SOURCE = `
using System; using System.Diagnostics; using System.IO; using System.Runtime.InteropServices;
public static class Gui {
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr window);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr window, int command);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr CreateWindowExW(int exStyle, string className, string title, uint style, int x, int y, int width, int height, IntPtr parent, IntPtr menu, IntPtr instance, IntPtr param);
  public static void Main(string[] args) {
    IntPtr window = CreateWindowExW(0x80, "STATIC", "", 0x00CF0000, -20000, -20000, 50, 50, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero);
    ShowWindow(window, ${SW_SHOWNORMAL});
    File.WriteAllText(args[0] + ".part", IsWindowVisible(window) + " " + Process.GetCurrentProcess().Id);
    File.Move(args[0] + ".part", args[0]);
  }
}`

const base = fs.mkdtempSync(path.join(os.tmpdir(), 'gui-program-'))
const gui = path.join(base, 'gui.exe')
let count = 0
const newLog = () => {
  return path.join(base, `${count++}.log`)
}
const readLog = async (log: string) => {
  while (!fs.existsSync(log)) {
    await new Promise((resolve) => {
      return setTimeout(resolve, 20)
    })
  }
  const [isVisible, pid] = fs.readFileSync(log, 'utf8').split(' ')
  return { isVisible: isVisible === 'True', pid: Number(pid) }
}

// Compiled by the C# compiler of Windows PowerShell
describe.runIf(process.platform === 'win32')('a GUI program on Windows', { timeout: 30_000 }, () => {
  beforeAll(() => {
    const compile = `Add-Type -OutputType WindowsApplication -OutputAssembly '${gui}' -TypeDefinition @'\n${SOURCE}\n'@`
    const encoded = Buffer.from(compile, 'utf16le').toString('base64')
    cp.execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded], {
      stdio: 'ignore',
      windowsHide: true,
    })
  }, 30_000)
  afterAll(() => {
    return removeWhenFree(base)
  })

  it('should show its window, however it is started', async () => {
    const batch = path.join(base, 'gui.cmd')
    fs.writeFileSync(batch, `@"${gui}" %*\r\n`)
    const starts: Record<string, (log: string) => unknown> = {
      waited: (log) => {
        return runProgram(gui, [log])
      },
      inherit: (log) => {
        return runProgram(gui, [log], { stdio: 'inherit' })
      },
      detached: (log) => {
        return runProgram(gui, [log], { detached: true })
      },
      background: (log) => {
        return runProgram(gui, [log], { background: true })
      },
      file: (log) => {
        return runFile(gui, [log])
      },
      batch: (log) => {
        return runFile(batch, [log])
      },
      sync: (log) => {
        return runProgramSync(gui, [log])
      },
      syncInherit: (log) => {
        return runProgramSync(gui, [log], { stdio: 'inherit' })
      },
      fileSync: (log) => {
        return runFileSync(gui, [log])
      },
    }
    for (const [name, start] of Object.entries(starts)) {
      const log = newLog()
      await start(log)
      expect([name, (await readLog(log)).isVisible]).toEqual([name, true])
    }
  })

  it('should hide its window when windowsHide says so', async () => {
    const waited = newLog()
    await runProgram(gui, [waited], { windowsHide: true })
    const sync = newLog()
    runProgramSync(gui, [sync], { windowsHide: true })
    expect((await readLog(waited)).isVisible).toBe(false)
    expect((await readLog(sync)).isVisible).toBe(false)
  })

  it('should be started itself in the background, by no node that holds a console, and with any ctrlC', async () => {
    const background = newLog()
    const { pid } = runProgram(gui, [background], { background: true })
    expect((await readLog(background)).pid).toBe(pid)
    const parent = newLog()
    await runProgram(gui, [parent], { ctrlC: 'parent' })
    expect((await readLog(parent)).isVisible).toBe(true)
  })
})
