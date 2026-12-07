import { Command } from '../Command'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findCommand } from '../findCommand'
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

    it('should name the command, the sibling that has the alias, and the aliases of every sibling', () => {
      const parent = new Command('parent')
      parent.command('build').addAliases('bd')
      const other = parent.command('other')
      expect(() => {
        other.addAliases('bd')
      }).toThrow(
        new Error(
          [
            `Could not add alias for the command, 'other'. Alias, "bd" is already used by a sibling command, 'build'.`,
            `build: b, bd`,
            `other: o`,
          ].join('\n')
        )
      )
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

    it('should name the path of the command in order, and what is taken', () => {
      const sub = new Command('g').command('sub')
      sub.command('child').addAliases('kid')
      expect(() => sub.command('kid')).toThrow(
        'Command name "g sub kid" is already used by a sibling command or its aliases: child, c, kid'
      )
      expect(Object.keys(sub.commands)).toEqual(['child'])
    })
  })

  describe('a generated alias', () => {
    it('should give way to a command of that name added later', () => {
      const parent = new Command('g')
      const buildProject = parent.command('build-project')
      expect(buildProject.aliases).toEqual(['bp'])
      const bp = parent.command('bp')
      expect(buildProject.aliases).toEqual([])
      expect(parent.parseArgv(['bp']).cmd).toBe(bp)
      expect(parent.parseArgv(['build-project']).cmd).toBe(buildProject)
    })

    it('should give way to an alias given by hand to a sibling', () => {
      const parent = new Command('g')
      const build = parent.command('build')
      const other = parent.command('other').addAliases('b')
      expect(build.aliases).toEqual([])
      expect(other.aliases).toEqual(['o', 'b'])
      expect(parent.parseArgv(['b']).cmd).toBe(other)
    })

    it('should not give way once it is given by hand too', () => {
      const parent = new Command('g')
      parent.command('build-project').addAliases('bp')
      expect(() => parent.command('bp')).toThrow(/already used/)
      const kept = parent.command('knip-check').setAliases('kc')
      expect(() => parent.command('kc')).toThrow(/already used/)
      expect(kept.aliases).toEqual(['kc'])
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

  describe('a command made elsewhere', () => {
    it('should be the subcommand, under the name given', () => {
      const parent = new Command('parent')
      const made = new Command('made')
      const child = parent.command('child', undefined, made)

      expect(child).toBe(made)
      expect(made.name).toBe('child')
      expect(made.parent).toBe(parent)
      expect(parent.commands).toEqual({ child: made })
      expect(made.aliases).toEqual(['c'])
      expect(Object.keys(made)).not.toContain('parent')
    })

    it('should be what the callback is called with', () => {
      const parent = new Command('parent')
      const made = new Command('made').addOption('-o, --own')
      const sub = parent.command('sub', (cmd) => cmd.addArgument('<input>'), made)

      expectTypeOf(sub).toEqualTypeOf<Command<[string], { help?: boolean; debug?: boolean; own?: boolean }>>()
      expect(sub).toBe(made)
      expect(made.arguments.map((a) => a.name)).toEqual(['input'])
    })

    it('should be added by addCommand, which returns the parent', () => {
      const made = new Command('made').addArgument('<input>')
      const parent = new Command('parent').addCommand('sub', undefined, made)

      const sub: typeof made = parent.commands.sub
      expect(sub).toBe(made)
    })

    it('should work as one that was made there: inherited options, its own, its action and its subcommands', async () => {
      const action = vi.fn()
      const made = new Command('made').addOption('-o, --own').setAction(action)
      const below = made.command('below')
      const parent = new Command('parent').addOption('-f, --force').addCommand('sub', undefined, made)

      expect(made.options.map((o) => o.name)).toEqual(['own'])
      const parsed = parent.parseArgv(['--force', 'sub', '--own'])
      expect(parsed.errors).toBeUndefined()
      expect(parsed.path).toEqual(['parent'])
      await parsed.execute()
      expect(action.mock.calls[0][0]).toEqual({ own: true, force: true })
      expect(parent.parseArgv(['sub', 'below', '-f']).cmd).toBe(below)
    })

    it('should print its help once, and keep a hook and a version it was given', async () => {
      const hook = vi.fn()
      const made = new Command('made').setVersion('2.0.0').addOptionHook('debug', hook)
      const parent = new Command('parent').setVersion('1.0.0').addCommand('sub', undefined, made)

      vi.mocked(console.log).mockClear()
      await parent.parseArgv(['sub', '--help']).execute()
      expect(console.log).toHaveBeenCalledTimes(1)
      await parent.parseArgv(['sub', '--version']).execute()
      expect(console.log).toHaveBeenLastCalledWith('2.0.0')
      const parsed = parent.parseArgv(['sub', '--debug'])
      expect(parsed.hooks.map((h) => h.name)).toEqual(['debug', 'debug'])
      await parsed.execute()
      expect(hook).toHaveBeenCalledTimes(1)
    })

    it('should keep its aliases, which a generated alias of a sibling gives way to', () => {
      const parent = new Command('parent')
      const build = parent.command('build')
      const made = new Command('made').setAliases('b', 'bp', 'build-project')
      parent.command('build-project', undefined, made)

      expect(build.aliases).toEqual([])
      expect(made.aliases).toEqual(['b', 'bp'])
      // `bp` was given by hand: it does not give way
      expect(() => parent.command('bp')).toThrow(/already used/)
    })

    it('should be refused, and left as it was, when it cannot be a subcommand there', () => {
      const parent = new Command('parent').addOption('-f, --force')
      parent.command('other').setAliases('o')
      const sub = parent.command('sub')
      const refused = (made: unknown) => {
        try {
          sub.command('new', undefined, made as Command)
        } catch (error) {
          return (error as Error).message
        }
      }

      const says = (why: string) => `Cannot add the command "made" as subcommand "new" of "sub": ${why}`
      expect(refused(new Command('x').command('made'))).toBe(says('it is a subcommand of "x"'))
      expect(refused(parent)).toBe(
        'Cannot add the command "parent" as subcommand "new" of "sub": "sub" is below it'
      )
      const long = new Command('made')
      long.command('below').addOption('-x, --force')
      expect(refused(long)).toBe(says('its option -x, --force has the long name or the short flag of -f, --force'))
      const short = new Command('made').addOption('-f, --fast')
      expect(refused(short)).toBe(says('its option -f, --fast has the long name or the short flag of -f, --force'))

      const made = new Command('made').setAliases('o')
      expect(() => parent.command('new', undefined, made)).toThrow(
        'Cannot add the command "made" as subcommand "new" of "parent": its alias "o" is used by the command "other"'
      )
      expect(made.parent).toBeUndefined()
      expect(made.name).toBe('made')
      expect(made.options.map((o) => o.name)).toEqual(['debug', 'help'])
      expect(Object.keys(parent.commands)).toEqual(['other', 'sub'])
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
