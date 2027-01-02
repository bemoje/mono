import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigState } from '../file/ConfigState'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { ListedMistake } from './ListedMistake'
import { commandsWithin } from '../defaults/commandsWithin'
import { readyStateOf } from '../file/readyStateOf'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { inFileOrder } from './inFileOrder'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { isStoppedBy } from './isStoppedBy'
import { loadAsFarAsValid } from '../file/loadAsFarAsValid'
import { textOfMistake } from './textOfMistake'

/**
 * Lists the mistakes that the config file has now, one line for each: the place, what is wrong, and the commands that
 * it stops. Nothing is written.
 */
export function mistakeLinesOf(cli: ICommand, state: ConfigState): string[] {
  const content = loadAsFarAsValid(state, readyStateOf(cli, state).reader)
  const commands = commandsWithin(cli)
  const stoppedBy = (mistake?: ConfigMistake): string => {
    const stopped = commands.filter((cmd) => {
      return isStoppedBy(cmd, mistake, state)
    })
    return stopped.map(defaultsKeyOf).join(', ') || 'no command'
  }
  if (state.failure) {
    return [lineOf(state.failure.message, stoppedBy())]
  }
  const ofFile = state.mistakes.map((mistake): ListedMistake => {
    return { ...mistake, stops: stoppedBy(mistake) }
  })
  const presets = isPlainObject(content) ? (content as { presets?: unknown }).presets : undefined
  const ofPresets = state.presets?.mistakesOf(presets) ?? []
  return inFileOrder([...ofFile, ...ofPresets], content).map((mistake) => {
    return lineOf(textOfMistake(mistake), mistake.stops)
  })
}

// when the text has more than one line, the commands come at the end of the
// first
function lineOf(text: string, stops: string): string {
  const [first, ...rest] = text.split('\n')
  return [`${first} (stops ${stops})`, ...rest].join('\n')
}
