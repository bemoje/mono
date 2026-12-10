import type { ConfigFile } from '@bemoje/config/ConfigFile'
import type { ConsoleLike } from '@bemoje/cli/ConsoleLike'
import type { TSchema } from '@sinclair/typebox'
import { defaultOpenInEditorCommand } from '@bemoje/os/defaultOpenInEditorCommand'
import { runProgram } from '@bemoje/run/runProgram'

/** Opens the config file in a text editor, with the defaults written in. Also a config that is not valid, to fix it. */
export async function editConfig(configFile: ConfigFile<TSchema>, logger: ConsoleLike): Promise<void> {
  try {
    configFile.load()
  } catch (error) {
    logger.error((error as Error).message)
  }
  const [program, ...args] = defaultOpenInEditorCommand().split(' ')
  await runProgram(program, [...args, configFile.filepath], { stdio: 'inherit' })
}
