import type { KeptConfig } from './KeptConfig'
import type { ValueSource } from '@bemoje/cli/ValueSource'
import { defaultsKeyOf } from '../defaultsKeyOf'
import { findConfigurableCommand } from '@bemoje/cli/findConfigurableCommand'

/**
 * The source of the defaults that a config sets: of a configurable option, what the part of the command that declared
 * it says. Its list is the whole list below what other sources and the command line add.
 */
export function configSourceOf(kept: KeptConfig): ValueSource {
  return {
    name: 'config',
    replacesDefault: true,
    valueOf: (option, cmd) => {
      const declaring = findConfigurableCommand(option, cmd)
      return declaring && kept.defaults?.[defaultsKeyOf(declaring)]?.[option.name]
    },
  }
}
