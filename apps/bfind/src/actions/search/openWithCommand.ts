import path from 'node:path'
import { pathWithPlace } from './content/places'
import { runProgram } from '@bemoje/run/runProgram'

/**
 * Starts the command, a program and its arguments, once for each file with its path after them, without waiting for
 * it: VS Code at the `line:column` of the file, when it has one. Throws when there is no such program.
 */
export function openWithCommand(
  [program, ...args]: readonly string[],
  fspaths: readonly string[],
  places: ReadonlyMap<string, string>
): void {
  // Not waited for: this process may end at a wait, the files after it unopened
  for (const fspath of fspaths) {
    const file = fileWordsOf(program, fspath, places.get(fspath))
    void runProgram(program, [...args, ...file], { background: true, reject: false })
  }
}

// Only VS Code takes a place, after its flag to go to one. It reads each part
// between colons that is a number as the line or the column, so a path with
// such a part gets no place: another file would be opened
function fileWordsOf(program: string, fspath: string, place: string | undefined): string[] {
  // Absolute: it reads as no option, and names the same file for a program that
  // is started elsewhere, as by cmd.exe in a UNC cwd. With the separators of
  // the OS: on Windows a slash starts an option, as in //server/a
  const operand = path.resolve(fspath)
  const isReadWhole = operand.split(':').every((part) => {
    return Number.isNaN(Number(part))
  })
  return place && program === 'code' && isReadWhole ? ['-g', pathWithPlace(operand, place)] : [operand]
}
