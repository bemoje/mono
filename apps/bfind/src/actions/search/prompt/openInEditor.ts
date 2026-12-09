import { defaultOpenInEditorCommand } from '@bemoje/os/defaultOpenInEditorCommand'
import { runProgram } from '@bemoje/run/runProgram'

/** Opens each file in the text editor that `bfind config edit` uses, without waiting for it to be closed. */
export async function openInEditor(fspaths: string[]): Promise<void> {
  const [program, ...args] = defaultOpenInEditorCommand()
    .split(' ')
    .filter((word) => word !== '-w')
  for (const fspath of fspaths) {
    await runProgram(program, [...args, fspath], { background: true })
  }
}
