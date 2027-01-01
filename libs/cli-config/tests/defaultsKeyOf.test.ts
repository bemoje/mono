import { Command } from '@bemoje/cli/Command'
import { defaultsKeyOf } from '../src/defaultsKeyOf'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(defaultsKeyOf.name, () => {
  it('should say the names from the root, never an alias', () => {
    const cli = new Command('app').addCommand('c | config', (cmd) => {
      return cmd.addCommand('r | restore')
    })
    expect(defaultsKeyOf(cli)).toBe('app')
    expect(defaultsKeyOf(cli.commands.config)).toBe('app config')
    expect(defaultsKeyOf(cli.commands.config.commands.restore)).toBe('app config restore')
  })
})
