import type { ICommand } from '../src/types/ICommand'
import { Command } from '../src/Command'
import { asPlugin } from './helpers/asPlugin'
import { completion } from '../src/completion'
import { defaultOf } from '../src/defaultOf'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findOption } from '../src/findOption'
import { it } from 'vitest'
import { recordSource } from './helpers/recordSource'

// app has the subcommands shell and run, and shell has the subcommand install
const app = () => {
  return new Command('app')
    .addOption('--debug')
    .addOption('--level <level>', {
      defaultValue: 'info',
      defaultValueDescription: 'the usual',
      description: 'How.',
    })
    .addCommand('shell', (cmd) => {
      return cmd
        .overrideOption('debug', { hideFromHelp: true, group: 'shell' })
        .overrideOption('level', { defaultValue: 'warn', description: 'How, in a shell.' })
        .addCommand('install', (install) => {
          return install.overrideOption('debug', { hideFromHelp: false })
        })
        .addCommand('remove')
    })
    .addCommand('run')
}

const commandsOf = () => {
  const root = app()
  const { shell, run } = root.commands
  return { root, shell, run, install: shell.commands.install, remove: shell.commands.remove }
}

const of = (cmd: ICommand, name: string) => {
  return findOption(cmd, name)
}

const helpOf = (cmd: Command<any, any, any, any>) => {
  return cmd.renderHelp({ noColor: true })
}

describe(Command.prototype.overrideOption.name, () => {
  it('should hold on the command and below it, and not above or beside it', () => {
    const { root, shell, run, remove } = commandsOf()
    for (const cmd of [shell, remove]) {
      expect(of(cmd, 'debug')).toMatchObject({ hideFromHelp: true, group: 'shell' })
      expect(of(cmd, 'level')).toMatchObject({ defaultValue: 'warn', description: 'How, in a shell.' })
    }
    for (const cmd of [root, run]) {
      expect(of(cmd, 'debug')).not.toHaveProperty('hideFromHelp')
      expect(of(cmd, 'level')).toMatchObject({ defaultValue: 'info', defaultValueDescription: 'the usual' })
    }
    expect(root.options[1]).not.toHaveProperty('group')
  })

  it('should let the nearest win, property by property, and switch back', () => {
    const { install } = commandsOf()
    expect(of(install, 'debug')).toMatchObject({ hideFromHelp: false, group: 'shell' })
    expect(of(install, 'level')).toMatchObject({ defaultValue: 'warn' })
  })

  it('should let the later of two of one command win, property by property', () => {
    const cmd = new Command('app')
      .addOption('--debug')
      .overrideOption('debug', { hideFromHelp: true, group: 'a', description: 'first' })
      .overrideOption('debug', { group: 'b', description: undefined })
    expect(of(cmd, 'debug')).toMatchObject({ hideFromHelp: true, group: 'b', description: 'first' })
  })

  it('should refuse what may not change, and a property that there is not', () => {
    const { install } = commandsOf()
    for (const refused of ['type', 'choices', 'flags', 'hidden']) {
      expect(() => {
        return install.overrideOption('debug', { group: 'g', [refused]: 'x' })
      }).toThrow(
        `Cannot override "${refused}" of the option "debug" of "app shell install": only description, group,`
      )
    }
    expect(of(install, 'debug')).toMatchObject({ group: 'shell' })
  })

  it('should let a command below take back each property', () => {
    const cli = new Command('app')
      .use(completion())
      .addOption('--level <level>', { defaultValue: 'info', description: 'How.' })
      .addCommand('off', (off) => {
        return off
          .overrideOption('level', {
            defaultValue: 'warn',
            defaultValueDescription: 'loud',
            description: 'Mine.',
            group: 'mine',
            hideFromHelp: true,
          })
          .addCommand('on', (on) => {
            return on.overrideOption('level', {
              defaultValue: 'info',
              description: 'How.',
              group: '',
              hideFromHelp: false,
            })
          })
      })
    const { off } = cli.commands
    const { on } = off.commands
    expect(helpOf(off)).not.toContain('--level')
    expect(helpOf(on)).toMatch(/^Options\n.*\n\s+--level <level>\s+How\. \(default: info\)$/m)
    expect(cli.plugins.completion.candidates(['off', '--l'])).toEqual([])
    expect(cli.plugins.completion.candidates(['off', 'on', '--l'])).toEqual([
      { text: '--level', description: 'How. (default: info)', term: '    --level <level>' },
    ])
  })

  it('should drop the description of a default that it changes, unless it says one', () => {
    const { shell } = commandsOf()
    expect(of(shell, 'level')?.defaultValueDescription).toBeUndefined()
    expect(helpOf(shell)).toContain('(default: warn)')
    shell.overrideOption('level', { defaultValueDescription: 'the loud one' })
    expect(helpOf(shell)).toContain('(default: the loud one)')
    shell.commands.install.overrideOption('level', { defaultValue: 'error' })
    expect(helpOf(shell.commands.install)).toContain('(default: error)')
  })

  it('should give the default that holds on the command to a command line of it', () => {
    const level = (...words: string[]) => {
      return app().parseArgv(words).opts
    }
    expect(level('run')).toMatchObject({ level: 'info' })
    expect(level('shell', 'install')).toMatchObject({ level: 'warn' })
    expect(level('shell', 'install', '--level', 'x')).toMatchObject({ level: 'x' })
  })

  it('should still read an option that is hidden', () => {
    const parsed = app().parseArgv(['shell', 'remove', '--debug'])
    expect(parsed.errors).toBeUndefined()
    expect(parsed.opts).toMatchObject({ debug: true })
  })

  it('should show each command its own help', () => {
    const { root, shell, install, remove } = commandsOf()
    expect(helpOf(root)).toMatch(/--debug[\s\S]*How\. \(default: the usual\)/)
    expect(helpOf(shell)).toContain('How, in a shell. (default: warn)')
    expect(helpOf(shell)).not.toContain('--debug')
    expect(helpOf(remove)).not.toContain('--debug')
    expect(helpOf(install)).toMatch(/Shell Options\s+--debug/)
  })

  it('should leave an option that is hidden out of the completion, on that command and below', () => {
    const cli = app().use(completion())
    const flagsAt = (...words: string[]) => {
      return cli.plugins.completion.candidates([...words, '--d']).map(({ text }) => {
        return text
      })
    }
    expect(flagsAt()).toEqual(['--debug'])
    expect(flagsAt('run')).toEqual(['--debug'])
    expect(flagsAt('shell', 'remove')).toEqual([])
    expect(flagsAt('shell', 'install')).toEqual(['--debug'])
  })

  it('should stand below what a source answers, and under what is added to it', () => {
    const cli = new Command('app')
      .addOption('--level <level>', { defaultValue: 'info' })
      .addOption('--ext [exts...]', { addsToDefault: true, defaultValue: ['.md'] })
      .addCommand('sub', (cmd) => {
        return cmd
          .overrideOption('level', { defaultValue: 'warn' })
          .overrideOption('ext', { defaultValue: ['.ts'] })
      })
    const { sub } = cli.commands
    const declared = cli.options.filter(({ builtin }) => {
      return !builtin
    })
    const valuesOnSub = () => {
      return declared.map((option) => {
        return defaultOf(option, sub).value
      })
    }
    expect(valuesOnSub()).toEqual(['warn', ['.ts']])
    cli.use(asPlugin(recordSource('record', { level: 'error', ext: ['.js'] })))
    expect(valuesOnSub()).toEqual(['error', ['.ts', '.js']])
  })

  it('should hold for an option that a command above gets later', () => {
    const cli = new Command('app').addCommand('sub', (cmd) => {
      return cmd.overrideOption('late' as never, { defaultValue: 'x' as never })
    })
    cli.addOption('--late [v]')
    expect(cli.parseArgv(['sub']).opts).toEqual({ late: 'x' })
  })

  it('should hold for an option of the command that a made one is added to', () => {
    const made = new Command('made').overrideOption('late' as never, { defaultValue: 'x' as never })
    expect(() => {
      return made.parseArgv([])
    }).toThrow('Cannot override the option "late" of "made": it has no such option.')
    const cli = new Command('app').addOption('--late [v]').addCommand('sub', made)
    expect(cli.parseArgv(['sub']).opts).toEqual({ late: 'x' })
  })

  it('should refuse the flag of an option in place of its name', () => {
    const cli = new Command('app').addOption('--debug').overrideOption('--debug' as never, { hideFromHelp: true })
    expect(() => {
      return cli.parseArgv([])
    }).toThrow('Cannot override the option "--debug" of "app": it has no such option.')
  })

  it('should refuse a name that the command has no option of, when the command line is read', () => {
    const cli = new Command('app').addCommand('sub', (cmd) => {
      return cmd.overrideOption('nope' as never, {})
    })
    const message = 'Cannot override the option "nope" of "app sub": it has no such option.'
    for (const words of [[], ['sub']]) {
      expect(() => {
        return cli.parseArgv(words)
      }).toThrow(message)
    }
  })

  it('should refuse a built-in option', () => {
    const cli = new Command('app').setVersion('1.0.0')
    cli.overrideOption('version' as never, { hideFromHelp: true })
    expect(() => {
      return cli.parseArgv([])
    }).toThrow('Cannot override the option "version" of "app": it is built in.')
  })

  it('should not be shared by two trees of one builder', () => {
    const build = () => {
      return new Command('app').addOption('--debug').addCommand('sub')
    }
    const first = build()
    const second = build()
    first.commands.sub.overrideOption('debug', { hideFromHelp: true })
    expect(of(first.commands.sub, 'debug')).toHaveProperty('hideFromHelp', true)
    expect(of(second.commands.sub, 'debug')).not.toHaveProperty('hideFromHelp')
  })

  describe('types', () => {
    it('should take only the name of an option that the command has, and no built-in one', () => {
      new Command('app')
        .setVersion('1.0.0')
        .addOption('--out-dir [dir]')
        .addCommand('sub', (cmd) => {
          cmd.overrideOption('outDir', { hideFromHelp: true })
          // @ts-expect-error -- no option of the command
          cmd.overrideOption('nope', {})
          // @ts-expect-error -- built in
          cmd.overrideOption('help', {})
          // @ts-expect-error -- built in
          cmd.overrideOption('version', {})
          return cmd
        })
      const own = new Command('app').addOption('--version <semver>', { required: false })
      expect(own.overrideOption('version', { defaultValue: '1' })).toBe(own)
    })

    it('should take only what may change, and a default of the type of the option', () => {
      const cmd = new Command('app')
        .addOption('--debug')
        .addOption('--depth <n>', { type: 'number', required: false })
        .addOption('--ext [exts...]')
      cmd.overrideOption('debug', { defaultValue: true, hideFromConfig: true })
      cmd.overrideOption('depth', { defaultValue: 2, group: 'x', description: 'y' })
      cmd.overrideOption('ext', { defaultValue: ['a'], defaultValueDescription: 'one' })
      // @ts-expect-error -- not of the type of the option
      cmd.overrideOption('debug', { defaultValue: 'yes' })
      // @ts-expect-error -- not of the type of the option
      cmd.overrideOption('depth', { defaultValue: '2' })
      // @ts-expect-error -- not a list
      cmd.overrideOption('ext', { defaultValue: 'a' })
      expect(() => {
        // @ts-expect-error -- may not change
        return cmd.overrideOption('depth', { choices: [1] })
      }).toThrow('Cannot override "choices"')
      expect(cmd.optionOverrides).toHaveLength(6)
    })
  })
})
