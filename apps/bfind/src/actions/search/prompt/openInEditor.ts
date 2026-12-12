import { defaultOpenInEditorCommand } from '@bemoje/os/defaultOpenInEditorCommand'
import { runProgram } from '@bemoje/run/runProgram'

/** The flag of an editor that makes its command wait until the file is closed. */
const WAIT_FLAG = '-w'

/** Opens each file in the text editor that `bfind config edit` uses, without waiting for it to be closed. */
export async function openInEditor(fspaths: string[]): Promise<void> {
  const [program, ...args] = defaultOpenInEditorCommand()
    .split(' ')
    .filter((word) => {
      return word !== WAIT_FLAG
    })
  for (const fspath of fspaths) {
    await runProgram(program, [...args, fspath], { background: true })
  }
}
