import { isOSX } from '@bemoje/os/isOSX'
import { isWindows } from '@bemoje/os/isWindows'
import path from 'node:path'
import { runProgram } from '@bemoje/run/runProgram'
import upath from 'upath'

/** Opens each file with the app that the OS opens its type with, without waiting for it. */
export async function openWithDefaultApp(fspaths: string[]): Promise<void> {
  for (const fspath of fspaths) {
    // Explorer opens a file with its app, but takes a path with forward slashes for another, and exits with 1
    const [program, arg] = isWindows()
      ? ['explorer.exe', path.win32.normalize(upath.resolve(fspath))]
      : [isOSX() ? 'open' : 'xdg-open', fspath]
    await runProgram(program, [arg], { background: true, reject: false })
  }
}
