import type { ConfigMistake } from '../types/ConfigMistake'
import type { KeptConfig } from './KeptConfig'

/** The key of the command whose part of the defaults the mistake is in, if it is in one. */
export function commandKeyOf({ place: [top, key] }: ConfigMistake, { commands }: KeptConfig): string | undefined {
  return top === 'defaults' && commands?.has(key) ? key : undefined
}
