import type { CliWithConfig } from '../types/CliWithConfig'
import type { ConfigMistake } from '../types/ConfigMistake'
import type { KeptConfig } from './KeptConfig'
import { commandsOfTree } from './commandsOfTree'
import { defaultsKeyOf } from '../defaultsKeyOf'
import { isStoppedBy } from './isStoppedBy'
import { loadAsFarAsValid } from './loadAsFarAsValid'
import { makeConfigFile } from './makeConfigFile'
import { textOfMistake } from './textOfMistake'

/**
 * Each mistake of the config as it is on disk, a line each: its place, the problem and the commands that it stops.
 * Nothing is written.
 */
export function mistakeLinesOf(cli: CliWithConfig, kept: KeptConfig): string[] {
  loadAsFarAsValid(kept, makeConfigFile(cli, kept, { isReadOnly: true }))
  const commands = commandsOfTree(cli)
  const lineOf = (text: string, mistake?: ConfigMistake): string => {
    const stopped = commands.filter((cmd) => {
      return isStoppedBy(cmd, mistake, kept)
    })
    const names = stopped.map(defaultsKeyOf).join(', ') || 'no command'
    // a text of more lines has them after the commands
    const [first, ...rest] = text.split('\n')
    return [`${first} (stops ${names})`, ...rest].join('\n')
  }
  if (kept.failure) {
    return [lineOf(kept.failure.message)]
  }
  return kept.mistakes.map((mistake) => {
    return lineOf(textOfMistake(mistake), mistake)
  })
}
