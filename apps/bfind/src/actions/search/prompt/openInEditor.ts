import { defaultOpenInEditorCommand } from '@bemoje/os/defaultOpenInEditorCommand'
import { pathWithPlace } from '../content/places'
import { runProgram } from '@bemoje/run/runProgram'
import upath from 'upath'

// Makes an editor's command wait until the file is closed
const WAIT_FLAG = '-w'

/**
 * Opens each file in the text editor that `bfind config edit` uses, without waiting for it to be closed: VS Code at
 * the `line:column` of the file, when it has one.
 */
export function openInEditor(fspaths: readonly string[], places: ReadonlyMap<string, string> = new Map()): void {
  const [program, ...args] = defaultOpenInEditorCommand()
    .split(' ')
    .filter((word) => {
      return word !== WAIT_FLAG
    })
  // Not waited for: this process may end at a wait, the files after it unopened
  for (const fspath of fspaths) {
    const file = fileWordsOf(program, fspath, places.get(fspath))
    void runProgram(program, [...args, ...file], { background: true })
  }
}

// Only VS Code takes a place, after its flag to go to one. It reads each part
// between colons that is a number as the line or the column, so a path with
// such a part gets no place: another file would be opened
function fileWordsOf(program: string, fspath: string, place: string | undefined): string[] {
  // Absolute: it reads as no option, and names the same file for an editor that
  // is started elsewhere, as by cmd.exe in a UNC cwd
  const operand = upath.resolve(fspath)
  const isReadWhole = operand.split(':').every((part) => {
    return Number.isNaN(Number(part))
  })
  return place && program === 'code' && isReadWhole ? ['-g', pathWithPlace(operand, place)] : [operand]
}
