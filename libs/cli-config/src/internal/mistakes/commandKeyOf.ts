import type { ConfigMistake } from '../../types/ConfigMistake'
import type { ConfigState } from '../file/ConfigState'
import { defaultsKeyOf } from '../../defaultsKeyOf'

/**
 * The key of the command that the mistake concerns, if it is of one: whose part of the defaults it is in, or that took
 * the plugin whose setting it is in.
 */
export function commandKeyOf(
  { place: [top, key] }: ConfigMistake,
  { added, completed }: ConfigState
): string | undefined {
  const taker = added.get(top)?.taker
  if (taker) {
    return defaultsKeyOf(taker)
  }
  return top === 'defaults' && completed?.commands?.has(key) ? key : undefined
}
