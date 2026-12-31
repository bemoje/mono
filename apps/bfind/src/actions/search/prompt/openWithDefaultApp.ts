import { asOperand } from '../../../util/asOperand'
import { isOSX } from '@bemoje/os/isOSX'
import { isWindows } from '@bemoje/os/isWindows'
import path from 'node:path'
import { runProgram } from '@bemoje/run/runProgram'
import upath from 'upath'

/** Opens each file with the app that the OS opens its type with, without waiting for it. */
export function openWithDefaultApp(fspaths: readonly string[]): void {
  // Not waited for: this process may end at a wait, the files after it unopened
  for (const fspath of fspaths) {
    const [program, arg] = openerOf(asOperand(fspath))
    void runProgram(program, [arg], { background: true, reject: false })
  }
}

function openerOf(fspath: string): [program: string, arg: string] {
  if (isOSX()) {
    return ['open', fspath]
  }
  // Explorer opens a file with its app, but takes a path with forward slashes
  // for another, and exits with 1
  return isWindows() ? ['explorer.exe', path.win32.normalize(upath.resolve(fspath))] : ['xdg-open', fspath]
}
