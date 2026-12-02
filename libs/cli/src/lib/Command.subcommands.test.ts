import { Command } from './Command'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findCommand } from './helpers/findCommand'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(Command.name, () => {
  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  describe(Command.prototype.command.name, () => {
    it('should create subcommand with proper parent-child relationship', () => {
      const parent = new Command('parent')
      parent.setVersion('1.0.0')
      const child = parent.command('child')

      expect(child.name).toBe('child')
      expect(child.version).toBeUndefined() // Does not inherit parent version
      expect(child.parent).toBe(parent)
      expect(Object.values(parent.commands)).toContain(child)
    })

    it('should use empty description when not provided', () => {
      const parent = new Command('parent')
      const child = parent.command('child')

      expect(child.description).toBe('')
    })
  })

  describe(Command.prototype.addCommand.name, () => {
    it('should add subcommand via callback and return parent', () => {
      const parent = new Command('parent')
      const result = parent.addCommand('child', (cmd) => {
        cmd.setDescription('child command')
        return cmd
      })
      expect(result).toBe(parent)
      expect(Object.keys(parent.commands)).toContain('child')
    })

    it('should allow subcommand configuration via callback', () => {
      const parent = new Command('parent')
      parent.addCommand('sub', (cmd) => {
        cmd.addArgument('<file>')
        return cmd
      })
      const sub = (parent.commands as Record<string, Command>).sub
      expect(sub.arguments).toHaveLength(1)
    })
  })

  describe('command hierarchy edge cases', () => {
    it('should handle commands with aliases in subcommand parsing', () => {
      const parent = new Command('parent')
      const child = parent.command('child')
      child.setAliases(['c', 'ch'])
      child.addArgument('<input>')

      const result1 = parent.parseArgv(['c', 'input.txt'])
      expect(result1.cmd).toBe(child)
      expect(result1.args).toEqual(['input.txt'])

      const result2 = parent.parseArgv(['ch', 'input.txt'])
      expect(result2.cmd).toBe(child)
      expect(result2.args).toEqual(['input.txt'])
    })

    it('should handle empty command name in findCommand', () => {
      const parent = new Command('parent')
      parent.command('child')

      expect(findCommand(parent, '')).toBeUndefined()
    })

    it('should handle null command name in findCommand', () => {
      const parent = new Command('parent')
      parent.command('child')

      expect(findCommand(parent, null as any)).toBeUndefined()
    })
  })

  describe('command alias generation fallback', () => {
    it('should fall back to two-char initials when single-char alias is taken', () => {
      const parent = new Command('parent')
      // first command takes 'b' as alias
      parent.command('build')
      // second command 'bundle' would want 'b' but it is taken, should try 'bu'
      parent.command('bundle')
      const bundleCmd = (parent.commands as Record<string, Command>).bundle
      expect(bundleCmd.aliases).toContain('bu')
    })

    it('should not add alias when both single and two-char initials are taken', () => {
      const parent = new Command('parent')
      // Take 'b' via build
      parent.command('build')
      // Take 'bu' via an alias on build
      const buildCmd = (parent.commands as Record<string, Command>).build
      buildCmd.addAliases('bu')
      // Now 'bundle' can't use 'b' or 'bu'
      parent.command('bundle')
      const bundleCmd = (parent.commands as Record<string, Command>).bundle
      expect(bundleCmd.aliases).not.toContain('b')
      expect(bundleCmd.aliases).not.toContain('bu')
    })
  })

  describe('no generated alias for a short name', () => {
    it('should give no alias to a name of one word and at most three characters', () => {
      const parent = new Command('parent')
      for (const name of ['a', 'ts', 'ws', 'wow', 'add']) {
        expect(parent.command(name).aliases, name).toEqual([])
      }
    })

    it('should not fall back to two letters for a short name either', () => {
      const parent = new Command('parent')
      // 'w' is taken, and 'wo' would be the two letters of 'wow'
      parent.command('watch')
      expect(parent.command('wow').aliases).toEqual([])
    })

    it('should leave the letter of a short name for a longer command', () => {
      const parent = new Command('parent')
      parent.command('ts')
      expect(parent.command('typecheck').aliases).toEqual(['t'])
    })

    it('should give an alias to a name of four characters, and to a short name of more than one word', () => {
      const parent = new Command('parent')
      expect(parent.command('knip').aliases).toEqual(['k'])
      expect(parent.command('a-b').aliases).toEqual(['ab'])
    })

    it('should keep the aliases a short name is given by hand', () => {
      const parent = new Command('parent')
      const sub = parent.command('ws').setAliases('w')
      expect(sub.aliases).toEqual(['w'])
      expect(parent.parseArgv(['w']).cmd).toBe(sub)
    })
  })

  describe('addAliases conflict', () => {
    it('should throw when alias conflicts with sibling command', () => {
      const parent = new Command('parent')
      parent.command('build')
      const other = parent.command('other')
      expect(() => {
        other.addAliases('build')
      }).toThrow(/already used by a sibling/)
    })
  })

  describe('command name duplication', () => {
    it('should throw when adding command with duplicate name', () => {
      const parent = new Command('parent')
      parent.command('child')
      expect(() => {
        parent.command('child')
      }).toThrow(/already used/)
    })
  })

  describe('command with callback', () => {
    it('should invoke callback and return its result', () => {
      const parent = new Command('parent')
      const child = parent.command('sub', (cmd) => {
        cmd.setDescription('from callback')
        return cmd
      })
      expect(child.description).toBe('from callback')
    })
  })

  describe('subcommand after arguments', () => {
    it('should throw when adding subcommand to command with arguments', () => {
      const cmd = new Command('test').addArgument('<input>')
      expect(() => {
        ;(cmd as unknown as Command).command('sub')
      }).toThrow(/already has arguments defined/)
    })
  })

  describe('argument after subcommands', () => {
    it('should throw when adding an argument to a command with subcommands', () => {
      const parent = new Command('parent')
      parent.command('child')
      expect(() => parent.addArgument('<input>')).toThrow(
        'Cannot add argument <input> to "parent" because it already has subcommands defined.'
      )
      expect(() => parent.addArgument('[inputs...]')).toThrow(/already has subcommands defined/)
      expect(parent.arguments).toEqual([])
    })

    it('should still take options and an action on a command with subcommands', async () => {
      const action = vi.fn()
      const parent = new Command('parent')
      const child = parent.command('child')
      parent.addOption('-f, --force').setAction(action)

      expect(parent.parseArgv(['child']).cmd).toBe(child)
      const parsed = parent.parseArgv(['--force'])
      expect(parsed.errors).toBeUndefined()
      await parsed.execute()
      expect(action).toHaveBeenCalledTimes(1)
    })
  })
})
