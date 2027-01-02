import type { Arguments } from '../src/types/Arguments'
import { Command } from '../src/Command'
import type { InferActionArgs } from '../src/types/InferActionArgs'
import type { InferActionOptions } from '../src/types/InferActionOptions'
import type { Mount } from '../src/types/Mount'
import type { Options } from '../src/types/Options'
import type { Plugins } from '../src/types/Plugins'
import type { RunContextOf } from '../src/types/RunContextOf'
import type { SubCommands } from '../src/types/SubCommands'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

function verbose<A extends Arguments, O extends Options, S extends SubCommands, P extends Plugins>(
  cmd: Command<A, O, S, P>
) {
  return cmd.addOption('-v, --verbose')
}

type Greeter = { greet: () => string }

// an object of its own at every use. The name has to be free
function greeter<
  A extends Arguments,
  O extends Options,
  S extends SubCommands,
  P extends Plugins & { greeter?: never },
>(cmd: Command<A, O, S, P>, mount: Mount<A, O, S, P>) {
  return mount('greeter', {
    greet: () => {
      return `hello from ${cmd.name}`
    },
  })
}

// needs the greeter
function shouter<A extends Arguments, O extends Options, S extends SubCommands, P extends { greeter: Greeter }>(
  cmd: Command<A, O, S, P>,
  mount: Mount<A, O, S, P>
) {
  return mount('shouter', {
    shout: () => {
      return cmd.plugins.greeter.greet().toUpperCase()
    },
  })
}

describe(Command.prototype.use.name, () => {
  it('should hand the plugin the command, and return what it returns', () => {
    const cmd = new Command('x')
    const other = new Command('other')
    const plugin = vi.fn(() => {
      return other
    })
    expect(cmd.use(plugin)).toBe(other)
    expect(plugin).toHaveBeenCalledWith(cmd, expect.any(Function))
  })

  it('should keep the types of the command, with those of what the plugin added', async () => {
    const action = vi.fn()
    const cmd = new Command('x')
      .addArgument('<file>')
      .addOption('-c, --color')
      .use(verbose)
      .setAction((file, opts) => {
        expectTypeOf(file).toEqualTypeOf<string>()
        expectTypeOf(opts.verbose).toEqualTypeOf<boolean | undefined>()
        expectTypeOf(opts.color).toEqualTypeOf<boolean | undefined>()
        action(file, opts.verbose)
      })
    await cmd.parseArgv(['f', '-v']).execute()
    expect(action).toHaveBeenCalledWith('f', true)
  })

  it('should keep the subcommands that are there and that are added', () => {
    const cli = new Command('x').addCommand('a').use(verbose).addCommand('b')
    expectTypeOf(cli.commands).toHaveProperty('a')
    expectTypeOf(cli.commands).toHaveProperty('b')
    expect(cli.parseArgv(['b', '-v']).opts).toMatchObject({ verbose: true })
  })
})

describe('mount', () => {
  it('should put what it is given on the command, typed, and keep the rest of the type', () => {
    const plugin: Greeter = {
      greet: () => {
        return 'hi'
      },
    }
    const cmd = new Command('x').addArgument('<file>').addOption('-c, --color')
    const taken = cmd.use((_, mount) => {
      return mount('greeter', plugin)
    })
    expect(taken).toBe(cmd)
    expect(taken.plugins.greeter).toBe(plugin)
    expectTypeOf(taken.plugins.greeter).toEqualTypeOf<Greeter>()
    expectTypeOf<InferActionArgs<typeof taken>>().toEqualTypeOf<[string]>()
    expectTypeOf<InferActionOptions<typeof taken>['color']>().toEqualTypeOf<boolean | undefined>()
  })

  it('should keep the plugins through every method that returns the command typed anew', () => {
    const cli = new Command('x')
      .use(greeter)
      .setVersion('1.0.0')
      .addOption('-c, --color')
      .addOption('-d, --depth <n>', { type: 'number' })
      .addCommand('a')
      .addCommand('made', new Command('made'))
      .setDefaultCommand('a')
    const cmd = new Command('y').use(greeter).addArgument('<file>').addArgument('[more...]')
    expectTypeOf(cli.plugins.greeter).toEqualTypeOf<Greeter>()
    expectTypeOf(cmd.plugins.greeter).toEqualTypeOf<Greeter>()
    expectTypeOf(cli.commands).toHaveProperty('a')
    expectTypeOf(cli.commands).toHaveProperty('made')
    expect(cli.plugins.greeter.greet()).toBe('hello from x')
  })

  it('should give it to the command that the callback of addCommand is handed, and to those below', () => {
    const cli = new Command('x').use(greeter).addCommand('a', (a) => {
      expectTypeOf(a.plugins.greeter).toEqualTypeOf<Greeter>()
      expect(a.plugins.greeter.greet()).toBe('hello from x')
      return a.addCommand('deep', (deep) => {
        return deep.use(shouter)
      })
    })
    expect(cli.commands.a.commands.deep.plugins.shouter.shout()).toBe('HELLO FROM X')
    expect(cli.commands.a.commands.deep.plugins.greeter).toBe(cli.plugins.greeter)
  })

  it('should give a command below what a parent takes after it, which its type does not say', () => {
    const cli = new Command('x').addCommand('a', (a) => {
      return a.addCommand('deep')
    })
    const taken = cli.use(greeter)
    const deep = taken.commands.a.commands.deep
    // @ts-expect-error declared before its parent took the plugin
    expect(deep.plugins.greeter).toBe(taken.plugins.greeter)
  })

  it('should leave the commands above without it', () => {
    const cli = new Command('x').addCommand('a', (a) => {
      return a.use(greeter)
    })
    expect('greeter' in cli.plugins).toBe(false)
    // @ts-expect-error a subcommand gives its parent no plugin
    expect(cli.plugins.greeter).toBeUndefined()
  })

  it('should refuse a name that a command below has, and leave the command without it', () => {
    const cli = new Command('x').addCommand('a', (a) => {
      return a.addCommand('deep', (deep) => {
        return deep.use(greeter)
      })
    })
    expect(() => {
      return cli.use(greeter)
    }).toThrow('Cannot add the plugin "greeter" to "x": it, or a command above or below it, has one of that name.')
    expect('greeter' in cli.plugins).toBe(false)
    expect(cli.commands.a.commands.deep.plugins.greeter.greet()).toBe('hello from deep')
  })

  it('should take one name on two commands beside each other', () => {
    const cli = new Command('x')
      .addCommand('a', (a) => {
        return a.use(greeter)
      })
      .addCommand('b', (b) => {
        return b.use(greeter)
      })
    expect(cli.commands.a.plugins.greeter.greet()).toBe('hello from a')
    expect(cli.commands.b.plugins.greeter.greet()).toBe('hello from b')
  })

  it('should refuse a name that the command has', () => {
    const cli = new Command('x').use(greeter)
    expect(() => {
      return cli.use((_, mount) => {
        return mount('greeter', {})
      })
    }).toThrow('Cannot add the plugin "greeter" to "x"')
  })

  it('should refuse a name that a command above has', () => {
    const cli = new Command('x').use(greeter)
    expect(() => {
      return cli.addCommand('a', (a) => {
        return a.addCommand('deep', (deep) => {
          return deep.use((_, mount) => {
            return mount('greeter', {})
          })
        })
      })
    }).toThrow('Cannot add the plugin "greeter" to "deep"')
  })

  it('should take every free name, also after use has returned', () => {
    let later: (name: string, plugin: object) => unknown = vi.fn()
    const cmd = new Command('x').use((own, mount) => {
      later = mount
      mount('one', {})
      mount('two', {})
      return own
    })
    later('three', {})
    expect(Object.keys(cmd.plugins)).toEqual(['one', 'two', 'three'])
  })

  it('should take a name that every object has', () => {
    const plugin = {}
    const cmd = new Command('x')
      .use((_, mount) => {
        return mount('toString', plugin)
      })
      .use((_, mount) => {
        return mount('__proto__', plugin)
      })
    expect(Object.keys(cmd.plugins)).toEqual(['toString', '__proto__'])
    expect(cmd.plugins.toString).toBe(plugin)
  })

  it('should share no object between two trees', () => {
    const [one, two] = ['one', 'two'].map((name) => {
      return new Command(name).use(greeter).addCommand('a', (a) => {
        return a.use(shouter)
      })
    })
    expect(one.plugins).not.toBe(two.plugins)
    expect(one.plugins.greeter).not.toBe(two.plugins.greeter)
    expect(two.commands.a.plugins.shouter.shout()).toBe('HELLO FROM TWO')
    expect('shouter' in one.plugins).toBe(false)
  })

  it('should keep the plugins of a command out of its JSON, which one that holds the command would make circular', () => {
    const cmd = new Command('x').use((_, mount) => {
      return mount('self', {} as { cmd?: object })
    })
    cmd.plugins.self.cmd = cmd
    expect(Object.keys(cmd)).not.toContain('plugins')
    expect(() => {
      return JSON.stringify(cmd)
    }).not.toThrow()
  })

  describe('of a command adopted elsewhere', () => {
    it('should give it those of its new parent, and keep its own, for the commands below it too', () => {
      const made = new Command('made').use(greeter).addCommand('deep')
      const own = made.plugins.greeter
      const cli = new Command('x')
        .use((_, mount) => {
          return mount('root', {})
        })
        .addCommand('made', made)
      const deep = cli.commands.made.commands.deep.plugins as Plugins
      expect(deep.greeter).toBe(own)
      expect(deep.root).toBe(cli.plugins.root)
      // @ts-expect-error made elsewhere: there at run time, and not typed
      expect(cli.commands.made.plugins.root).toBe(cli.plugins.root)
    })

    it('should give it what the new parent takes later', () => {
      const made = new Command('made')
      const cli = new Command('x').addCommand('made', made).use(greeter)
      expect((made.plugins as Plugins).greeter).toBe(cli.plugins.greeter)
    })
  })

  describe('of a command adopted elsewhere that has a name of its new parent', () => {
    it('should refuse the command, also when one below it has the name, and leave it as it was', () => {
      const made = new Command('made').use(greeter)
      const deep = new Command('made').addCommand('deep', (sub) => {
        return sub.use(greeter)
      })
      for (const command of [made, deep]) {
        const cli = new Command('x').use(greeter)
        expect(() => {
          return cli.addCommand('sub', command)
        }).toThrow('it or a command below it has a plugin "greeter", as "x" has')
        expect(command.parent).toBeUndefined()
        expect(Object.keys(cli.commands)).toEqual([])
      }
    })
  })

  describe('in a run', () => {
    it('should be typed on the command of an action, a middleware and the action of an option', async () => {
      const seen: string[] = []
      const cli = new Command('x').use(greeter).addCommand('a', (a) => {
        return a
          .use(shouter)
          .addOption('-f, --flag', {
            action: ({ cmd }) => {
              seen.push(cmd.plugins.greeter.greet())
            },
          })
          .addMiddleware(async (ctx, next) => {
            seen.push(ctx.cmd.plugins.shouter.shout())
            await next()
          })
          .setAction((opts, ctx) => {
            expectTypeOf(opts.flag).toEqualTypeOf<boolean | undefined>()
            seen.push(ctx.cmd.plugins.shouter.shout())
          })
      })
      await cli.parseArgv(['a']).execute()
      await cli.parseArgv(['a', '-f']).execute()
      expect(seen).toEqual(['HELLO FROM X', 'HELLO FROM X', 'hello from x'])
    })

    it('should be typed in the action of an option of every kind', () => {
      const cmd = new Command('x')
        .use(greeter)
        .addOption('--flag', {
          action: ({ cmd }) => {
            return cmd.plugins.greeter.greet()
          },
        })
        .addOption('--on', {
          defaultValue: true,
          action: ({ cmd }) => {
            return cmd.plugins.greeter.greet()
          },
        })
        .addOption('--required <v>', {
          action: ({ cmd }) => {
            return cmd.plugins.greeter.greet()
          },
        })
        .addOption('--maybe <v>', {
          required: false,
          action: ({ cmd }) => {
            return cmd.plugins.greeter.greet()
          },
        })
        .addOption('--list <v...>', {
          action: ({ cmd }) => {
            return cmd.plugins.greeter.greet()
          },
        })
        .addOption('--some <v...>', {
          required: false,
          action: ({ cmd }) => {
            return cmd.plugins.greeter.greet()
          },
        })
        .addOption('--optional [v]', {
          action: ({ cmd }) => {
            return cmd.plugins.greeter.greet()
          },
        })
        .addOption('--preset [v]', {
          defaultValue: 'a',
          action: ({ cmd }) => {
            return cmd.plugins.greeter.greet()
          },
        })
        .addOption('--many [v...]', {
          action: ({ cmd }) => {
            // @ts-expect-error no such plugin
            return cmd.plugins.shouter
          },
        })
      expect(cmd.options).toHaveLength(10)
    })

    it('should be typed in the only context, the context of the run and the parse result', async () => {
      const cli = new Command('x').use(greeter).setAction(
        (ctx) => {
          return ctx.cmd.plugins.greeter.greet()
        },
        { onlyCtx: true }
      )
      expectTypeOf<RunContextOf<typeof cli>['cmd']['plugins']['greeter']>().toEqualTypeOf<Greeter>()
      const parsed = cli.parseArgv([])
      expectTypeOf(parsed.cmd.plugins.greeter).toEqualTypeOf<Greeter>()
      await expect(parsed.execute()).resolves.toBe('hello from x')
    })
  })

  describe('of a plugin whose type says that the name has to be free', () => {
    it('should not compile where the command or one above it has the name', () => {
      const cli = new Command('x').use(greeter)
      expect(() => {
        // @ts-expect-error a greeter is there
        cli.use(greeter)
      }).toThrow('Cannot add the plugin "greeter" to "x"')
      expect(() => {
        cli.addCommand('a', (a) => {
          // @ts-expect-error a greeter is above
          a.use(greeter)
          return a
        })
      }).toThrow('Cannot add the plugin "greeter" to "a"')
    })
  })

  describe('of a plugin that needs another', () => {
    it('should compile where the other is, on the command or above it', () => {
      const here = new Command('x').use(greeter).use(shouter)
      const below = new Command('y').use(greeter).addCommand('a', (a) => {
        return a.use(shouter)
      })
      expect(here.plugins.shouter.shout()).toBe('HELLO FROM X')
      expect(below.commands.a.plugins.shouter.shout()).toBe('HELLO FROM Y')
    })

    it('should not compile where the other is not', () => {
      const alone = new Command('x')
      const below = new Command('y').addCommand('a', (a) => {
        return a.use(greeter)
      })
      expect(() => {
        // @ts-expect-error no greeter
        alone.use(shouter)
        // @ts-expect-error a greeter below is none here
        below.use(shouter)
        new Command('z').addCommand('a', (a) => {
          // @ts-expect-error no greeter above
          a.use(shouter)
          return a
        })
      }).not.toThrow()
    })
  })
})

describe(Command.prototype.beforeRead.name, () => {
  const tree = () => {
    const calls: string[] = []
    const note = (name: string) => {
      return () => {
        calls.push(name)
      }
    }
    const cli = new Command('x')
      .addCommand('a', (a) => {
        return a.beforeRead(note('a')).addCommand('deep', (deep) => {
          return deep.beforeRead(note('deep'))
        })
      })
      .addCommand('b', (b) => {
        return b.beforeRead(note('b'))
      })
      .beforeRead(note('root 1'))
      .beforeRead(note('root 2'))
    return { cli, calls }
  }
  const order = ['root 1', 'root 2', 'a', 'deep', 'b']

  it('should call those of the whole tree once, root first, then depth first', () => {
    const { cli, calls } = tree()
    expect(calls).toEqual([])
    cli.commands.a.commands.deep.parseArgv([])
    cli.parseArgv(['b'])
    cli.renderHelp()
    expect(calls).toEqual(order)
  })

  it('should call them before help is rendered', () => {
    const { cli, calls } = tree()
    cli.commands.b.renderHelp()
    expect(calls).toEqual(order)
  })

  it('should call them before a subcommand is looked for and a word is read', () => {
    const cli = new Command('x')
    cli.beforeRead(() => {
      cli.addCommand('late', (late) => {
        return late.addOption('-c, --color').beforeRead(() => {
          late.addOption('-q, --quiet')
        })
      })
    })
    expect(cli.parseArgv(['late', '-c', '-q']).opts).toMatchObject({ color: true, quiet: true })
  })

  it('should let a default that is set there hold and be shown', () => {
    const cli = new Command('x').addOption('-s, --size [n]', { defaultValue: '1' })
    cli.beforeRead(() => {
      cli.options.at(-1)!.defaultValue = '7'
    })
    expect(cli.renderHelp({ noColor: true })).toContain('default: 7')
    expect(cli.parseArgv([]).opts.size).toBe('7')
  })

  it('should call each once when one renders help', () => {
    const prepare = vi.fn()
    const cli = new Command('x')
    cli.beforeRead(() => {
      cli.renderHelp()
      prepare()
    })
    cli.parseArgv([])
    expect(prepare).toHaveBeenCalledTimes(1)
  })

  it('should throw on what is thrown, and not call it again', () => {
    const prepare = vi.fn(() => {
      throw new Error('No config')
    })
    const cli = new Command('x').beforeRead(prepare)
    expect(() => {
      return cli.parseArgv([])
    }).toThrow('No config')
    expect(cli.parseArgv([]).errors).toBeUndefined()
    expect(prepare).toHaveBeenCalledTimes(1)
    expect(() => {
      return new Command('y').beforeRead(prepare).renderHelp()
    }).toThrow('No config')
  })
})

describe(Command.prototype.whenComplete.name, () => {
  it('should be called once, after every beforeRead of the tree, root first, then depth first', () => {
    const calls: string[] = []
    const note = (name: string) => {
      return () => {
        calls.push(name)
      }
    }
    const cli = new Command('x')
      .addCommand('a', (a) => {
        return a.whenComplete(note('a complete')).addCommand('deep', (deep) => {
          return deep.beforeRead(note('deep'))
        })
      })
      .whenComplete(note('root complete'))
    // rendering help comes back to the tree while it is prepared
    cli.beforeRead(() => {
      cli.renderHelp()
      note('root')()
    })
    cli.parseArgv(['a', 'deep'])
    cli.parseArgv([])
    expect(calls).toEqual(['deep', 'root', 'root complete', 'a complete'])
  })

  it('should call one added while they run once, after all of them, and let it see what they added', () => {
    const seen: string[][] = []
    const cli = new Command('x')
      .whenComplete(() => {
        cli.whenComplete(() => {
          seen.push(
            cli.commands.a.options.map(({ long }) => {
              return long
            })
          )
        })
      })
      .addCommand('a', (a) => {
        return a.whenComplete(() => {
          a.addOption('-q, --quiet')
        })
      })
    expect(cli.parseArgv(['a', '-q']).opts).toMatchObject({ quiet: true })
    cli.parseArgv([])
    expect(seen).toEqual([['quiet']])
  })

  it('should wait for a command that is added where the beforeRead of the tree has passed', () => {
    const cli = new Command('x').addCommand('a').addCommand('b')
    cli.commands.b.beforeRead(() => {
      cli.commands.a.addCommand('late', (late) => {
        return late.beforeRead(() => {
          late.addOption('-q, --quiet')
        })
      })
    })
    const seen = vi.fn()
    cli.whenComplete(() => {
      seen(cli.commands.a.commands)
      expect(Object.values(cli.commands.a.commands as Record<string, Command>)[0].options).toHaveLength(1)
    })
    cli.parseArgv([])
    expect(seen).toHaveBeenCalledTimes(1)
  })
})
