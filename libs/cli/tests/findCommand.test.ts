import { Command } from '../src/Command'
import type { ICommand } from '../src/types/ICommand'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findCommand } from '../src/findCommand'
import { it } from 'vitest'

function mockSubcommand(name: string, aliases: string[] = []): ICommand {
  return { name, aliases } as unknown as ICommand
}

function mockCmd(commands: { [name: string]: ICommand } = {}): ICommand {
  return { commands } as unknown as ICommand
}

describe(findCommand.name, () => {
  it('should find subcommand by name', () => {
    const sub = mockSubcommand('build')
    expect(findCommand(mockCmd({ build: sub }), 'build')).toBe(sub)
  })

  it('should find subcommand by alias', () => {
    const sub = mockSubcommand('build', ['b'])
    expect(findCommand(mockCmd({ build: sub }), 'b')).toBe(sub)
  })

  it('should return undefined if subcommand is not found', () => {
    expect(findCommand(mockCmd({ build: mockSubcommand('build') }), 'test')).toBeUndefined()
  })

  it('should return undefined if command has no subcommands', () => {
    expect(findCommand(mockCmd(), 'build')).toBeUndefined()
  })

  it.each(['constructor', 'toString', '__proto__'])('should not take %s for a subcommand', (word) => {
    expect(findCommand(mockCmd({ build: mockSubcommand('build') }), word)).toBeUndefined()
  })

  it('should find a subcommand named as a property of every object, by name and by alias', () => {
    const sub = mockSubcommand('constructor', ['toString'])
    const cmd = mockCmd({ constructor: sub })
    expect(findCommand(cmd, 'constructor')).toBe(sub)
    expect(findCommand(cmd, 'toString')).toBe(sub)
  })

  it('should give it as the type that is asked for, also one with plugins', () => {
    const cli = new Command('x').addCommand('a', (a) => {
      return a.use((_, { mount }) => {
        return mount('greeting', { text: 'hi' })
      })
    })
    const found = findCommand<typeof cli.commands.a>(cli, 'a')
    expectTypeOf(found).toEqualTypeOf<typeof cli.commands.a | undefined>()
    expect(found?.plugins.greeting.text).toBe('hi')
  })

  it('should find among multiple subcommands', () => {
    const build = mockSubcommand('build', ['b'])
    const test = mockSubcommand('test', ['t'])
    const cmd = mockCmd({ build, test })
    expect(findCommand(cmd, 'test')).toBe(test)
    expect(findCommand(cmd, 't')).toBe(test)
    expect(findCommand(cmd, 'b')).toBe(build)
  })
})
