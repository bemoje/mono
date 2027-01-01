import assert from 'node:assert'
import { Command } from '../src/Command'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findDeclaringCommand } from '../src/findDeclaringCommand'
import { getCommandOptions } from '../src/getCommandOptions'
import { it } from 'vitest'

describe(findDeclaringCommand.name, () => {
  const cli = () => {
    return new Command('x')
      .addCommand('sub', (sub) => {
        return sub.addOption('--own')
      })
      .addOption('--above')
  }

  it('examples', () => {
    expect(() => {
      const root = cli()
      assert.strictEqual(findDeclaringCommand({ long: 'above' }, root.commands.sub), root, 'inherited')
    }).not.toThrow()
  })

  it('should be the command itself for an option of its own, and nothing for one it does not have', () => {
    const root = cli()
    expect(findDeclaringCommand({ long: 'own' }, root.commands.sub)).toBe(root.commands.sub)
    expect(findDeclaringCommand({ long: 'own' }, root)).toBeUndefined()
  })

  it('should tell a builtin option from one of the user with its name', () => {
    const root = new Command('x').addCommand('sub', (sub) => {
      return sub.setVersion('1')
    })
    root.addOption('--version')
    const { sub } = root.commands
    const version = getCommandOptions(sub).find(({ long }) => {
      return long === 'version'
    })!
    expect(findDeclaringCommand(version, sub)).toBe(root)
  })
})
