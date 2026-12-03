import path from 'node:path'

/** The taskkill of Windows, by its full path where the Windows folder is known, as execa finds it. */
export default function getFullPathOfWindowsTaskkill(): string {
  const { SystemRoot } = process.env
  return SystemRoot ? path.win32.join(SystemRoot, 'System32', 'taskkill.exe') : 'taskkill.exe'
}
