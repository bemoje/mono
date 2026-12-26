import type { Options } from 'execa'
import type { SyncOptions } from 'execa'
import path from 'node:path'
import { platform } from './platform'

/**
 * Whether a child is held in a hidden console of its own (`startChildHeldInHiddenConsoleOnWindows`): a `detached` one
 * on Windows. Not one that is to have a window, as a GUI program is, or with an IPC channel, which the node that holds it would take for
 * its own; and not where this process is no plain node (an Electron app, a single executable), which would run itself.
 */
export function isHeldInHiddenConsoleOnWindows(options: Options | SyncOptions): boolean {
  const { detached, ipc, ipcInput, gracefulCancel, windowsHide } = options as Options
  return (
    platform.isWindows() &&
    detached === true &&
    windowsHide !== false &&
    !(ipc ?? (ipcInput !== undefined || gracefulCancel)) &&
    path.win32.basename(process.execPath).toLowerCase() === 'node.exe'
  )
}
