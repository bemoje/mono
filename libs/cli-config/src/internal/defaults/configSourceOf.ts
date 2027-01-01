import type { KeptConfig } from '../file/KeptConfig'
import type { ValueSource } from '@bemoje/cli/ValueSource'
import { configuredValueOf } from './configuredValueOf'

/**
 * The source of the defaults that a config sets: of an option that is configurable on the command, what the nearest part
 * says. Its list is the whole list below what other sources and the command line add.
 */
export function configSourceOf(kept: KeptConfig): ValueSource {
  return {
    name: 'config',
    replacesDefault: true,
    valueOf: (option, cmd) => {
      return configuredValueOf(option, cmd, kept.defaults)
    },
  }
}
