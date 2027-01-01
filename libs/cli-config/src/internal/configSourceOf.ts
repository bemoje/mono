import type { KeptConfig } from './KeptConfig'
import type { ValueSource } from '@bemoje/cli/ValueSource'
import { defaultsKeyOf } from '../defaultsKeyOf'
import { findDeclaringCommand } from '@bemoje/cli/findDeclaringCommand'
import { isConfigurable } from '@bemoje/cli/isConfigurable'

/**
 * The source of the defaults that a config sets: of a configurable option, what the part of the command that declared
 * it says. Its list is the whole list below what other sources and the command line add.
 */
export function configSourceOf(kept: KeptConfig): ValueSource {
  return {
    name: 'config',
    replacesDefault: true,
    valueOf: (option, cmd) => {
      const declaring = isConfigurable(option) ? findDeclaringCommand(option, cmd) : undefined
      return declaring && kept.defaults?.[defaultsKeyOf(declaring)]?.[option.name]
    },
  }
}
