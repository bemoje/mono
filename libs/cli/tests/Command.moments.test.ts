import { Command } from '../src/Command'
import type { ICommand } from '../src/types/ICommand'
import type { Options } from '../src/types/Options'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

type Moment = 'onSetup' | 'onCommandsAdded' | 'onReady'

const MOMENTS: readonly Moment[] = ['onSetup', 'onCommandsAdded', 'onReady']

/** Creates a plugin that adds the callbacks to one moment, in this order. */
function on(moment: Moment, ...callbacks: (() => void)[]) {
  return <C extends ICommand>(cmd: C, pluginBuilder: { [M in Moment]: (callback: () => void) => unknown }): C => {
    for (const callback of callbacks) {
      pluginBuilder[moment](callback)
    }
    return cmd
  }
}

function recorder() {
  const calls: string[] = []
  const note = (name: string) => {
    return () => {
      calls.push(name)
    }
  }
  return { calls, note }
}

function longNamesOf(cmd: ICommand): string[] {
  return cmd.options.map(({ long }) => {
    return long
  })
}

describe('the moments of an app', () => {
  const tree = () => {
    const { calls, note } = recorder()
    const cli = new Command('x')
      .use(on('onReady', note('root ready')))
      .use(on('onCommandsAdded', note('root commandsAdded')))
      .addCommand('a', (a) => {
        return a
          .use(on('onSetup', note('a setup')))
          .use(on('onReady', note('a ready')))
          .addCommand('deep', (deep) => {
            return deep
              .use(on('onSetup', note('deep setup')))
              .use(on('onCommandsAdded', note('deep commandsAdded')))
          })
      })
      .addCommand('b', (b) => {
        return b.use(on('onSetup', note('b setup')))
      })
      .use(on('onSetup', note('root setup 1'), note('root setup 2')))
    return { cli, calls }
  }
  const order = [
    'root setup 1',
    'root setup 2',
    'a setup',
    'deep setup',
    'b setup',
    'root commandsAdded',
    'deep commandsAdded',
    'root ready',
    'a ready',
  ]

  it('should run each callback once, moment after moment, those of the root first, then depth first', () => {
    const { cli, calls } = tree()
    expect(calls).toEqual([])
    cli.commands.a.commands.deep.parseArgv([])
    cli.parseArgv(['b'])
    cli.renderHelp()
    expect(calls).toEqual(order)
  })

  it('should run them before any command renders its first help', () => {
    const { cli, calls } = tree()
    cli.commands.b.renderHelp()
    expect(calls).toEqual(order)
  })

  it('should run no other callback while one of them parses or renders help', () => {
    const { calls, note } = recorder()
    const cli = new Command('x').addCommand('a', (a) => {
      return a.use(on('onSetup', note('a')))
    })
    cli.use(
      on('onSetup', () => {
        cli.renderHelp()
        cli.parseArgv(['a'])
        note('root')()
      })
    )
    cli.parseArgv([])
    expect(calls).toEqual(['root', 'a'])
  })

  it.each(MOMENTS)('should run a callback that is added while those of %s run, after the others', (moment) => {
    const { calls, note } = recorder()
    const cli = new Command('x').addCommand('a', (a) => {
      return a.use(on(moment, note('a')))
    })
    cli.use(
      on(moment, () => {
        cli.use(on(moment, note('late')))
      })
    )
    cli.use(on(moment, note('root')))
    cli.parseArgv([])
    expect(calls).toEqual(['root', 'a', 'late'])
  })

  it('should run the callbacks of a command that is added late, also above the one that adds it', () => {
    const cli = new Command('x').addCommand('a').addCommand('b')
    const seen = vi.fn()
    cli.use(
      on('onCommandsAdded', () => {
        seen(longNamesOf(Object.values<ICommand>(cli.commands.a.commands)[0]))
      })
    )
    cli.commands.b.use(
      on('onSetup', () => {
        cli.commands.a.addCommand('late', (late) => {
          return late.use(
            on('onSetup', () => {
              late.addOption('-q, --quiet')
            })
          )
        })
      })
    )
    expect(cli.parseArgv(['a', 'late', '-q']).opts).toMatchObject({ quiet: true })
    expect(seen.mock.calls).toEqual([[['quiet']]])
  })

  it.each(MOMENTS)('should refuse a callback of %s once it has ended', (moment) => {
    const cli = new Command('x').addCommand('a')
    cli.parseArgv([])
    const message = `Cannot add a callback of ${moment} to "a": that moment has ended, so it would never run.`
    expect(() => {
      cli.commands.a.use(on(moment, vi.fn()))
    }).toThrow(message)
  })

  it('should refuse a callback of a moment that ended while a later one runs', () => {
    const cli = new Command('x')
    cli.use(
      on('onReady', () => {
        cli.use(on('onCommandsAdded', vi.fn()))
      })
    )
    expect(() => {
      return cli.parseArgv([])
    }).toThrow('Cannot add a callback of onCommandsAdded to "x"')
  })

  it.each(MOMENTS)('should refuse an async callback of %s, whose additions would come too late', (moment) => {
    const cli = new Command('x')
    cli.use(
      on(moment, async () => {
        await Promise.resolve()
      })
    )
    expect(() => {
      return cli.parseArgv([])
    }).toThrow(`A callback of ${moment} returned a promise`)
  })

  it('should throw on what a callback throws, and run the others, but not that one, at the next command line', () => {
    const { calls, note } = recorder()
    const failing = vi.fn(() => {
      throw new Error('No config')
    })
    const cli = new Command('x').use(on('onSetup', failing, note('setup'))).use(on('onReady', note('ready')))
    expect(() => {
      return cli.parseArgv([])
    }).toThrow('No config')
    expect(calls).toEqual([])
    expect(cli.parseArgv([]).errors).toBeUndefined()
    expect(failing).toHaveBeenCalledTimes(1)
    expect(calls).toEqual(['setup', 'ready'])
    expect(() => {
      return new Command('y').use(on('onSetup', failing)).renderHelp()
    }).toThrow('No config')
  })

  it('should give the same for the plugins in any order', () => {
    const seen: string[][] = []
    const read = <C extends ICommand>(
      cmd: C,
      pluginBuilder: { onReady: (callback: () => void) => unknown }
    ): C => {
      pluginBuilder.onReady(() => {
        seen.push(longNamesOf(cmd.commands.late))
      })
      return cmd
    }
    const addOption = <C extends Command<[], any, any, any>>(
      cmd: C,
      pluginBuilder: { onCommandsAdded: (callback: () => void) => unknown }
    ): C => {
      pluginBuilder.onCommandsAdded(() => {
        cmd.commands.late.addOption('-q, --quiet')
      })
      return cmd
    }
    const addCommand = <C extends Command<[], any, any, any>>(
      cmd: C,
      pluginBuilder: { onSetup: (callback: () => void) => unknown }
    ): C => {
      pluginBuilder.onSetup(() => {
        cmd.addCommand('late')
      })
      return cmd
    }
    const clis = [
      new Command('x').use(read).use(addOption).use(addCommand),
      new Command('x').use(addOption).use(addCommand).use(read),
      new Command('x').use(addCommand).use(read).use(addOption),
    ]
    const results = clis.map((cli) => {
      return cli.parseArgv(['late', '-q']).opts
    })
    expect(results).toEqual([{ quiet: true }, { quiet: true }, { quiet: true }])
    expect(seen).toEqual([['quiet'], ['quiet'], ['quiet']])
  })

  describe('with a command made elsewhere', () => {
    it('should run its callbacks with those of the app', () => {
      const { calls, note } = recorder()
      const made = new Command('made').use(on('onSetup', note('made')))
      const cli = new Command('x').addCommand('made', made).use(on('onSetup', note('root')))
      cli.parseArgv([])
      expect(calls).toEqual(['root', 'made'])
    })

    it('should not run again those that it ran on its own, and take more of them', () => {
      const { calls, note } = recorder()
      const made = new Command('made').use(on('onSetup', note('own')))
      made.parseArgv([])
      const cli = new Command('x').addCommand('made', made)
      made.use(on('onSetup', note('later')))
      cli.parseArgv([])
      expect(calls).toEqual(['own', 'later'])
    })

    it('should refuse it with a callback for a moment that has ended, and leave both as they were', () => {
      const made = new Command('made').addCommand('deep', (deep) => {
        return deep.use(on('onReady', vi.fn()))
      })
      const cli = new Command('x')
      cli.parseArgv([])
      expect(() => {
        return cli.addCommand('made', made)
      }).toThrow(
        'Cannot add the command "made" to "x": it has a callback of onReady, and that moment has ended, so it would never run.'
      )
      expect(Object.keys(cli.commands)).toEqual([])
      expect(made.parent).toBeUndefined()
    })
  })
})

describe('onSetup', () => {
  it('should add commands before a subcommand is looked for', () => {
    const cli = new Command('x')
    cli.use(
      on('onSetup', () => {
        cli.addCommand('late', (late) => {
          return late.addOption('-c, --color')
        })
      })
    )
    expect(cli.parseArgv(['late', '-c']).opts).toMatchObject({ color: true })
  })

  it('should let a default that is set there hold and be shown', () => {
    const cli = new Command('x').addOption('-s, --size [n]', { defaultValue: '1' })
    cli.use(
      on('onSetup', () => {
        cli.options.at(-1)!.defaultValue = '7'
      })
    )
    expect(cli.renderHelp({ noColor: true })).toContain('default: 7')
    expect(cli.parseArgv([]).opts.size).toBe('7')
  })

  it('should return the plugin builder, as the other moments do', () => {
    new Command('x').use((cmd, pluginBuilder) => {
      for (const moment of MOMENTS) {
        expect(pluginBuilder[moment](vi.fn())).toBe(pluginBuilder)
      }
      return cmd
    })
  })
})

describe('onCommandsAdded', () => {
  it('should add options, and refuse a command', () => {
    const cli = new Command('x').addCommand('a')
    cli.use(
      on('onCommandsAdded', () => {
        cli.commands.a.addOption('-q, --quiet')
        cli.addCommand('late')
      })
    )
    expect(() => {
      return cli.parseArgv([])
    }).toThrow(
      'Cannot add the command "late" to "x" in a callback of onCommandsAdded: ' +
        'add a command in onSetup, and anything else in onSetup or onCommandsAdded.'
    )
    expect(cli.parseArgv(['a', '-q']).opts).toMatchObject({ quiet: true })
  })
})

describe('onReady', () => {
  it.each<[string, (cmd: Command) => void]>([
    [
      'command "late"',
      (cmd) => {
        cmd.addCommand('late')
      },
    ],
    [
      'argument "[late]"',
      (cmd) => {
        cmd.addArgument('[late]')
      },
    ],
    [
      'option "--late"',
      (cmd) => {
        cmd.addOption('--late')
      },
    ],
    [
      'option "--version"',
      (cmd) => {
        cmd.setVersion('1.0.0')
      },
    ],
    [
      'option override "help"',
      (cmd: Command<[], Options>) => {
        cmd.overrideOption('help', {})
      },
    ],
  ])('should refuse the %s, and add nothing', (what, add) => {
    const cmd = new Command('x')
    cmd.use(
      on('onReady', () => {
        add(cmd)
      })
    )
    expect(() => {
      return cmd.parseArgv([])
    }).toThrow(`Cannot add the ${what} to "x" in a callback of onReady`)
    expect(cmd).toMatchObject({ arguments: [], optionOverrides: [], version: undefined })
    expect(longNamesOf(cmd)).toEqual(['help'])
    expect(Object.keys(cmd.commands)).toEqual([])
  })

  it('should leave a command of another app free, and the app once it has run', () => {
    const cli = new Command('x')
    const other = new Command('other')
    cli.use(
      on('onReady', () => {
        other.addOption('--free')
      })
    )
    cli.parseArgv([])
    cli.addOption('--after')
    expect([longNamesOf(other), longNamesOf(cli)]).toEqual([
      ['help', 'free'],
      ['help', 'after'],
    ])
  })
})
