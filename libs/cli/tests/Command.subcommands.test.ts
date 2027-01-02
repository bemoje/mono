import { Command } from '../src/Command'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { findCommand } from '../src/findCommand'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(Command.name, () => {
  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  describe(`${Command.prototype.addCommand.name} without a callback`, () => {
    it('should create subcommand with proper parent-child relationship', () => {
      const parent = new Command('parent')
      parent.setVersion('1.0.0')
      const child = parent.addCommand('child').commands.child

      expect(child.name).toBe('child')
      expect(child.version).toBeUndefined() // Does not inherit parent version
      expect(child.parent).toBe(parent)
      expect(Object.values(parent.commands)).toContain(child)
    })

    it('should use empty description when not provided', () => {
      const parent = new Command('parent')
      const child = parent.addCommand('child').commands.child

      expect(child.description).toBe('')
    })
  })

  describe('a subcommand added by its aliases and its name', () => {
    it('should be the name after the last |, with the words before it as its aliases', () => {
      const parent = new Command('app')
      const search = parent.addCommand('s | search').commands.search
      expect(search.name).toBe('search')
      expect(search.aliases).toEqual(['s'])
      expect(parent.commands).toEqual({ search })
      const install = parent.addCommand('i|add | install').commands.install
      expect([install.name, install.aliases]).toEqual(['install', ['i', 'add']])
    })

    it('should be found by its name and by each alias', () => {
      const parent = new Command('app').addCommand('s | search', (cmd) => {
        return cmd
      })
      expectTypeOf(parent.commands).toHaveProperty('search')
      expectTypeOf(parent.commands).not.toHaveProperty('s | search')
      expect(findCommand(parent, 's')?.name).toBe('search')
      expect(findCommand(parent, 'search')?.name).toBe('search')
    })

    it('should give a command made elsewhere the name and the aliases', () => {
      const made = new Command('x')
      const parent = new Command('app').addCommand('s | search', made)
      expectTypeOf(parent.commands.search).toEqualTypeOf<Command>()
      expect([made.name, made.aliases, made.parent]).toEqual(['search', ['s'], parent])
    })

    it('should throw for an alias that a sibling has, and for an empty name or alias', () => {
      const parent = new Command('app')
      parent.addCommand('s | search')
      expect(() => {
        return parent.addCommand('s | show')
      }).toThrow('The alias "s" of the command "show" is already used by the command "search".')
      for (const spec of ['', ' | search', 's | ', 's || search']) {
        expect(() => {
          return parent.addCommand(spec)
        }, spec).toThrow(
          `A subcommand is added by its name, or by its aliases and its name: 's | search'. Got "${spec}".`
        )
      }
    })
  })

  it('should type a subcommand added by its aliases and its name by its name alone', () => {
    const cli = new Command('app')
      .addCommand('s | search', (cmd) => {
        return cmd
      })
      .addCommand('i | add | install', (cmd) => {
        return cmd
      })
      .addCommand('list', (cmd) => {
        return cmd
      })
    expectTypeOf<keyof typeof cli.commands>().toEqualTypeOf<'search' | 'install' | 'list'>()
    expect(Object.keys(cli.commands)).toEqual(['search', 'install', 'list'])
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

    it('should add no subcommand when its callback throws', () => {
      const parent = new Command('parent').addCommand('kept')
      expect(() => {
        parent.addCommand('s | sub', () => {
          throw new TypeError('broken')
        })
      }).toThrow(new TypeError('broken'))
      expect(Object.keys(parent.commands)).toEqual(['kept'])
    })
  })

  describe('command hierarchy edge cases', () => {
    it('should handle commands with aliases in subcommand parsing', () => {
      const parent = new Command('parent')
      const child = parent.addCommand('child').commands.child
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
      parent.addCommand('child')

      expect(findCommand(parent, '')).toBeUndefined()
    })

    it('should handle null command name in findCommand', () => {
      const parent = new Command('parent')
      parent.addCommand('child')

      expect(findCommand(parent, null as any)).toBeUndefined()
    })
  })

  describe('aliases', () => {
    it('should be none, unless they are given by hand', () => {
      const parent = new Command('parent')
      for (const name of ['a', 'ts', 'knip', 'typecheck', 'build-project']) {
        expect(parent.addCommand(name).commands[name].aliases, name).toEqual([])
      }
      const sub = parent.addCommand('ws').commands.ws.setAliases('w')
      expect(sub.aliases).toEqual(['w'])
      expect(parent.parseArgv(['w']).cmd).toBe(sub)
    })

    it('should add none of them when one of them is refused', () => {
      const parent = new Command('app').addCommand('taken')
      const sub = parent.addCommand('ws').commands.ws
      expect(() => {
        sub.addAliases('x', 'taken')
      }).toThrow(/is already used by the command/)
      expect(sub.aliases).toEqual([])
    })

    it('should keep the aliases when one of those set in their place is refused', () => {
      const parent = new Command('app').addCommand('taken')
      const sub = parent.addCommand('ws').commands.ws.setAliases('w', 'work')
      expect(() => {
        sub.setAliases('x', 'taken')
      }).toThrow(/is already used by the command/)
      expect(sub.aliases).toEqual(['w', 'work'])
      expect(sub.setAliases('work', 'x', 'ws').aliases).toEqual(['x', 'work'])
    })

    it('should add no subcommand with an alias that is refused, made here or elsewhere', () => {
      const parent = new Command('app').addCommand('a')
      const made = new Command('made')
      expect(() => {
        parent.addCommand('a | b')
      }).toThrow(/is already used by the command/)
      expect(() => {
        parent.addCommand('a | c', made)
      }).toThrow(/is already used by the command/)
      expect(Object.keys(parent.commands)).toEqual(['a'])
      expect([made.name, made.parent]).toEqual(['made', undefined])
      expect(made.parseArgv(['--help']).optionAction?.name).toBe('help')
    })

    it('should not be added twice, nor be the name of the command', () => {
      const sub = new Command('parent').addCommand('ws').commands.ws.setAliases('w')
      expect(sub.addAliases('w', 'ws', 'x').aliases).toEqual(['w', 'x'])
    })
  })

  describe('addAliases conflict', () => {
    it('should throw when alias conflicts with sibling command', () => {
      const parent = new Command('parent')
      parent.addCommand('build')
      const other = parent.addCommand('other').commands.other
      expect(() => {
        other.addAliases('build')
      }).toThrow(/is already used by the command/)
    })

    it('should name the command, the sibling that has the alias, and the aliases of every sibling', () => {
      const parent = new Command('parent')
      parent.addCommand('build').commands.build.addAliases('bd')
      const other = parent.addCommand('other').commands.other
      expect(() => {
        other.addAliases('bd')
      }).toThrow(
        new Error(
          [
            `The alias "bd" of the command "other" is already used by the command "build".`,
            `build: bd`,
            `other: `,
          ].join('\n')
        )
      )
    })
  })

  describe('command name duplication', () => {
    it('should throw when adding command with duplicate name', () => {
      const parent = new Command('parent')
      parent.addCommand('child')
      expect(() => {
        parent.addCommand('child')
      }).toThrow(/already used/)
    })

    it('should name the path of the command in order, and what is taken', () => {
      const sub = new Command('g').addCommand('sub').commands.sub
      sub.addCommand('child').commands.child.addAliases('kid')
      expect(() => {
        return sub.addCommand('kid')
      }).toThrow('Command name "g sub kid" is already used by a sibling command or its aliases: child, kid')
      expect(Object.keys(sub.commands)).toEqual(['child'])
    })
  })

  describe('command with callback', () => {
    it('should invoke the callback with the subcommand', () => {
      const parent = new Command('parent')
      const child = parent.addCommand('sub', (cmd) => {
        cmd.setDescription('from callback')
        return cmd
      }).commands.sub
      expect(child.description).toBe('from callback')
    })
  })

  describe('a command made elsewhere', () => {
    it('should be the subcommand, under the name given', () => {
      const parent = new Command('parent')
      const made = new Command('made')
      const child: typeof made = parent.addCommand('child', made).commands.child

      expect(child).toBe(made)
      expect(made.name).toBe('child')
      expect(made.parent).toBe(parent)
      expect(parent.commands).toEqual({ child: made })
      expect(Object.keys(made)).not.toContain('parent')
    })

    it('should be added by addCommand, which returns the parent', () => {
      const made = new Command('made').addArgument('<input>')
      const parent = new Command('parent').addCommand('sub', made)

      const sub: typeof made = parent.commands.sub
      expect(sub).toBe(made)
    })

    it('should work as one that was made there: inherited options, its own, its action and its subcommands', async () => {
      const action = vi.fn()
      const made = new Command('made').addOption('-o, --own')
      const below = made.addCommand('below').commands.below.setAction(action)
      const parent = new Command('parent').addOption('-f, --force').addCommand('sub', made)

      expect(
        made.options.map((o) => {
          return o.name
        })
      ).toEqual(['own'])
      const parsed = parent.parseArgv(['--force', 'sub', '--own', 'below'])
      expect(parsed.errors).toBeUndefined()
      expect(parsed.cmd).toBe(below)
      expect(parsed.path).toEqual(['parent', 'sub'])
      await parsed.execute()
      expect(action.mock.calls[0][0]).toEqual({ own: true, force: true })
    })

    it('should print its help once, and keep a version it was given', async () => {
      const made = new Command('made').setVersion('2.0.0')
      const parent = new Command('parent').setVersion('1.0.0').addCommand('sub', made)

      vi.mocked(console.log).mockClear()
      await parent.parseArgv(['sub', '--help']).execute()
      expect(console.log).toHaveBeenCalledTimes(1)
      await parent.parseArgv(['sub', '--version']).execute()
      expect(console.log).toHaveBeenLastCalledWith('2.0.0')
    })

    it('should keep its aliases, but not one that is its new name', () => {
      const parent = new Command('parent')
      const made = new Command('made').setAliases('b', 'bp', 'build-project')
      parent.addCommand('build-project', made)

      expect(made.aliases).toEqual(['b', 'bp'])
      expect(() => {
        return parent.addCommand('bp')
      }).toThrow(/already used/)
    })

    it('should be refused, and left as it was, when it cannot be a subcommand there', () => {
      const parent = new Command('parent').addOption('-f, --force')
      parent.addCommand('other').commands.other.setAliases('o')
      const sub = parent.addCommand('sub').commands.sub
      const refused = (made: unknown) => {
        try {
          sub.addCommand('new', made as Command)
        } catch (error) {
          return (error as Error).message
        }
      }

      const says = (why: string) => {
        return `Cannot add the command "made" as subcommand "new" of "sub": ${why}`
      }
      expect(refused(new Command('x').addCommand('made').commands.made)).toBe(says('it is a subcommand of "x"'))
      expect(refused(parent)).toBe(
        'Cannot add the command "parent" as subcommand "new" of "sub": "sub" is below it'
      )
      const long = new Command('made')
      long.addCommand('below').commands.below.addOption('-x, --force')
      expect(refused(long)).toBe(says('its option -x, --force has the long name or the short flag of -f, --force'))
      const short = new Command('made').addOption('-f, --fast')
      expect(refused(short)).toBe(says('its option -f, --fast has the long name or the short flag of -f, --force'))

      const made = new Command('made').setAliases('o')
      expect(() => {
        return parent.addCommand('new', made)
      }).toThrow(
        'Cannot add the command "made" as subcommand "new" of "parent": its alias "o" is used by the command "other"'
      )
      expect(made.parent).toBeUndefined()
      expect(made.name).toBe('made')
      expect(
        made.options.map((o) => {
          return o.name
        })
      ).toEqual(['help'])
      expect(Object.keys(parent.commands)).toEqual(['other', 'sub'])
    })
  })

  describe('subcommand after arguments', () => {
    it('should throw when adding subcommand to command with arguments', () => {
      const cmd = new Command('test').addArgument('<input>')
      expect(() => {
        ;(cmd as unknown as Command).addCommand('sub')
      }).toThrow(/already has arguments defined/)
    })
  })

  describe('argument after subcommands', () => {
    it('should throw when adding an argument to a command with subcommands', () => {
      const parent = new Command('parent')
      parent.addCommand('child')
      expect(() => {
        return parent.addArgument('<input>')
      }).toThrow('Cannot add argument <input> to "parent" because it already has subcommands defined.')
      expect(() => {
        return parent.addArgument('[inputs...]')
      }).toThrow(/already has subcommands defined/)
      expect(parent.arguments).toEqual([])
    })

    it('should still take options on a command with subcommands', () => {
      const parent = new Command('parent')
      const child = parent.addCommand('child').commands.child
      parent.addOption('-f, --force')

      expect(parent.parseArgv(['child']).cmd).toBe(child)
      expect(parent.parseArgv(['--force']).errors).toBeUndefined()
    })
  })

  describe('an action and subcommands', () => {
    it('should throw when an action is set on a command with subcommands', () => {
      const parent = new Command('parent')
      parent.addCommand('child')
      expect(() => {
        return parent.setAction(() => {})
      }).toThrow('Cannot set an action on "parent" because it has subcommands defined.')
      expect(parent.action).toBeUndefined()
    })

    it('should throw when a subcommand is added to a command with an action', () => {
      const parent = new Command('parent').setAction(() => {})
      expect(() => {
        return parent.addCommand('child')
      }).toThrow('Cannot add subcommand "child" to "parent" because it has an action.')
      expect(() => {
        return parent.addCommand('child', new Command('made')).commands.child
      }).toThrow(/because it has an action/)
      expect(parent.commands).toEqual({})
    })
  })

  describe(Command.prototype.setDefaultCommand.name, () => {
    const app = () => {
      return new Command('app')
        .setVersion('1.0.0')
        .addCommand('s | search', (cmd) => {
          return cmd
            .addArgument('[words...]')
            .addOption('-c, --cwd [dir]')
            .addOption('-t, --text [text]')
            .setAction((words, opts) => {
              return { words, opts }
            })
        })
        .addCommand('i | index', (cmd) => {
          return cmd.setAction(() => {
            return 'indexed'
          })
        })
        .setDefaultCommand('search')
    }

    it('should run a command line that names no subcommand by it', async () => {
      expect(app().parseArgv(['a', 'b']).name).toBe('search')
      expect(app().parseArgv([]).name).toBe('search')
      expect(await app().parseArgv(['a', '-t', 'x']).execute()).toEqual({ words: ['a'], opts: { text: 'x' } })
    })

    it('should leave one that names a subcommand to it, read by the options of the default', () => {
      expect(app().parseArgv(['index']).name).toBe('index')
      expect(app().parseArgv(['s', 'index']).args).toEqual([['index']])
      expect(app().parseArgv(['-c', 'index']).opts).toMatchObject({ cwd: 'index' })
    })

    it('should keep --help and --version for the command itself', () => {
      for (const words of [['--help'], ['a', '-h'], ['-t', 'x', '--version']]) {
        expect(app().parseArgv(words).name, words.join(' ')).toBe('app')
      }
      expect(app().parseArgv(['search', '--help']).name).toBe('search')
      // `h` is the value of an option of the default subcommand, and no flag
      expect(app().parseArgv(['-th']).name).toBe('search')
    })

    it('should refuse what is no subcommand', () => {
      expect(() => {
        return new Command('app').setDefaultCommand('nosuch')
      }).toThrow('Cannot make "nosuch" the default command of "app": it has no such subcommand.')
    })
  })
})
