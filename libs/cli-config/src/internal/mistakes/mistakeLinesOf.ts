import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigState } from '../file/ConfigState'
import type { ICommand } from '@bemoje/cli/ICommand'
import type { ListedMistake } from '../../types/ListedMistake'
import { commandsOfTree } from '../defaults/commandsOfTree'
import { completedOf } from '../file/completedOf'
import { defaultsKeyOf } from '../../defaultsKeyOf'
import { inFileOrder } from './inFileOrder'
import { isPlainObject } from 'es-toolkit/predicate/isPlainObject'
import { isStoppedBy } from './isStoppedBy'
import { loadAsFarAsValid } from '../file/loadAsFarAsValid'
import { textOfMistake } from './textOfMistake'

/**
 * Each mistake of the config as it is on disk, a line each: its place, the problem and what it stops. Nothing is
 * written.
 */
export function mistakeLinesOf(cli: ICommand, state: ConfigState): string[] {
  const content = loadAsFarAsValid(state, completedOf(cli, state).reader)
  const commands = commandsOfTree(cli)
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
  const ofSettings = [...state.added].flatMap(([name, { check }]) => {
    return check?.(isPlainObject(content) ? (content as Record<string, unknown>)[name] : undefined) ?? []
  })
  return inFileOrder([...ofFile, ...ofSettings], content).map((mistake) => {
    return lineOf(textOfMistake(mistake), mistake.stops)
  })
}

// a text of more lines has them after what is stopped
function lineOf(text: string, stops: string): string {
  const [first, ...rest] = text.split('\n')
  return [`${first} (stops ${stops})`, ...rest].join('\n')
}
