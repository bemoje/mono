import { defaultOpenInEditorCommand } from '@bemoje/os/defaultOpenInEditorCommand'
import { pathWithPlace } from '../content/places'
import { runProgram } from '@bemoje/run/runProgram'

// Makes an editor's command wait until the file is closed
const WAIT_FLAG = '-w'

/**
 * Opens each file in the text editor that `bfind config edit` uses, without waiting for it to be closed: VS Code at
 * the `line:column` of the file, when it has one.
 */
export async function openInEditor(
  fspaths: string[],
  places: ReadonlyMap<string, string> = new Map()
): Promise<void> {
  const [program, ...args] = defaultOpenInEditorCommand()
    .split(' ')
    .filter((word) => {
      return word !== WAIT_FLAG
    })
  for (const fspath of fspaths) {
    const file = fileWordsOf(program, fspath, places.get(fspath))
    await runProgram(program, [...args, ...file], { background: true })
  }
}

// Only VS Code takes a place, after its flag to go to one
function fileWordsOf(program: string, fspath: string, place: string | undefined): string[] {
  return place && program === 'code' ? ['-g', pathWithPlace(fspath, place)] : [fspath]
}
