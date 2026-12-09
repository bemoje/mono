import { configFile } from '../../config'
import { defaultOpenInEditorCommand } from '@bemoje/os/defaultOpenInEditorCommand'
import { runProgram } from '@bemoje/run/runProgram'

/** Opens the config file in a text editor, with the defaults written in. Also a config that is not valid, to fix it. */
export async function editConfig(): Promise<void> {
  try {
    configFile.load()
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
  }
  const [program, ...args] = defaultOpenInEditorCommand().split(' ')
  await runProgram(program, [...args, configFile.filepath], { stdio: 'inherit' })
}
