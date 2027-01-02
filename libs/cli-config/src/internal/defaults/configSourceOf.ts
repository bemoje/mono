import type { ConfigState } from '../file/ConfigState'
import type { ValueSource } from '@bemoje/cli/ValueSource'
import { configuredValueOf } from './configuredValueOf'

/**
 * Creates the value source that looks up an option in the defaults of the config.
 *
 * A list in the config is the whole list, so it replaces the default of the app, also for an option that adds to its
 * default. What the user types is added to it, and so are the values of the sources that are asked before the config.
 */
export function configSourceOf(state: ConfigState): ValueSource {
  return {
    name: 'config',
    replacesDefault: true,
    valueFor: (option, cmd) => {
      return configuredValueOf(option, cmd, state.defaults)
    },
  }
}
