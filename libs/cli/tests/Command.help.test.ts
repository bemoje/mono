import { Command } from '../src/Command'
import { Help } from '../src/Help'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(Command.name, () => {
  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
  })

  describe(Command.prototype.renderHelp.name, () => {
    it('should render basic help with command info', () => {
      const cmd = new Command('myapp')
      cmd.setVersion('1.0.0')

      const help = cmd.renderHelp()

      expect(help).toContain('myapp')
    })

    it('should strip ANSI colors when noColor is true', () => {
      const cmd = new Command('myapp')
      cmd.setVersion('1.0.0')

      const colorHelp = cmd.renderHelp()
      const plainHelp = cmd.renderHelp({ noColor: true })

      expect(plainHelp).not.toContain('\x1b[')
      expect(plainHelp.length).toBeLessThanOrEqual(colorHelp.length)
    })

    it('should render help with arguments and options', () => {
      const cmd = new Command('myapp')
      cmd.setVersion('1.0.0')
      cmd
        .addArgument('<input>')
        .addArgument('[output]', { defaultValue: 'out.txt' })
        .addOption('-v, --verbose', { description: 'verbose output' })
        .addOption('-f, --format <type>', { description: 'output format' })

      const help = cmd.renderHelp()

      expect(help).toContain('<input>')
      expect(help).toContain('[output]')
      expect(help).toContain('-v, --verbose')
      expect(help).toContain('-f, --format')
    })

    it('should render help with subcommands', () => {
      const parent = new Command('myapp')
      parent.setVersion('1.0.0')
      parent.addCommand('build')
      parent.addCommand('test')

      const help = parent.renderHelp()

      expect(help).toContain('build')
      expect(help).toContain('test')
    })

    it('should render help with variadic arguments and options', () => {
      const cmd = new Command('myapp')
      cmd
        .addArgument('<files...>')
        .addOption('-i, --include <patterns...>', { description: 'include patterns' })
        .addOption('-e, --exclude [patterns...]', { description: 'exclude patterns' })

      const help = cmd.renderHelp()

      expect(help).toContain('<files...>')
      expect(help).toContain('<patterns...>')
      expect(help).toContain('[patterns...]')
    })

    it('should render help with complex command structure', () => {
      const cmd = new Command('myapp')
      cmd.setVersion('1.0.0')
      cmd.setSummary('A test application')
      cmd.setDescription('This is a test application', 'with multiple lines of description')
      cmd.setGroup('tools')
      cmd
        .addOption('-v, --verbose', { description: 'verbose output' })
        .addOption('-f, --format <type>', { description: 'output format', choices: ['json', 'xml'] })
        .addOption('-o, --output [path]', { description: 'output path', defaultValue: 'dist' })

      const build = cmd.addCommand('build').commands.build
      build.setSummary('Build the project')
      build.addArgument('<source>')

      const help = cmd.renderHelp()

      expect(help).toContain('myapp')
      expect(help).toContain('This is a test application') // The summary might not be in the help if description is present
      expect(help).toContain('build')
    })
  })

  describe(Command.prototype.createHelp.name, () => {
    it('should make a help of the command anew, as its extensions and those above it leave it', () => {
      const root = new Command('app').setHelpSettings({ helpWidth: 50 })
      const sub = root.addCommand('run').commands.run.setHelpSettings({ recursive: true })
      const help = sub.createHelp()
      expect(help).toBeInstanceOf(Help)
      expect(help).not.toBe(sub.createHelp())
      expect([help.helpWidth, help.recursive]).toEqual([50, true])
    })
  })

  describe(Command.prototype.extendHelp.name, () => {
    it('should call the callback with the Help of each render', () => {
      const cmd = new Command('test')
      const seen: Help[] = []
      cmd.extendHelp((help) => {
        return void seen.push(help)
      })
      expect(seen).toEqual([])
      cmd.renderHelp()
      cmd.renderHelp()
      expect(seen).toHaveLength(2)
      expect(seen[0]).toBeInstanceOf(Help)
      expect(seen[1]).not.toBe(seen[0])
    })

    it('should return this for chaining', () => {
      const cmd = new Command('test')
      const result = cmd.extendHelp(() => {})
      expect(result).toBe(cmd)
    })

    it('should reach the subcommands, also those added before it', () => {
      const root = new Command('e')
      const sub = root.addCommand('sub').commands.sub
      root.extendHelp((help) => {
        help.usageDisplayOptionsAs = '[options]'
      })
      expect(root.renderHelp({ noColor: true }).split('\n')[0]).toBe('Usage e [cmd] [options]')
      expect(sub.renderHelp({ noColor: true }).split('\n')[0]).toBe('Usage e sub [options]')
    })

    it('should let a later setting win, and that of a subcommand over that of its parent', () => {
      const root = new Command('e')
        .extendHelp((help) => {
          return (help.usageDisplayOptionsAs = '[first]')
        })
        .extendHelp((help) => {
          return (help.usageDisplayOptionsAs = '[second]')
        })
      const sub = root.addCommand('sub').commands.sub.extendHelp((help) => {
        return (help.usageDisplayOptionsAs = '[sub]')
      })
      expect(root.renderHelp({ noColor: true })).toContain('[second]')
      expect(sub.renderHelp({ noColor: true })).toContain('e sub [sub]')
    })
  })

  describe(Command.prototype.setHelpSettings.name, () => {
    it('should set the settings of the help of the command and of those below it, and return the command', () => {
      const root = new Command('e')
      const sub = root.addCommand('sub').commands.sub
      expect(root.setHelpSettings({ usageDisplayOptionsAs: '[options]' })).toBe(root)
      expect(root.renderHelp({ noColor: true }).split('\n')[0]).toBe('Usage e [cmd] [options]')
      expect(sub.renderHelp({ noColor: true }).split('\n')[0]).toBe('Usage e sub [options]')
    })

    it('should come after the extensions added before it, and before those added after it', () => {
      const root = new Command('e')
        .extendHelp((help) => {
          help.styleTitle = (str) => {
            return str.toUpperCase()
          }
          help.usageDisplayOptionsAs = '[first]'
        })
        .setHelpSettings({ usageDisplayOptionsAs: '[second]' })
      expect(root.renderHelp({ noColor: true }).split('\n')[0]).toBe('USAGE e [second]')
      root.extendHelp((help) => {
        help.usageDisplayOptionsAs = '[third]'
      })
      expect(root.renderHelp({ noColor: true }).split('\n')[0]).toBe('USAGE e [third]')
    })
  })

  describe('the help after the command changed', () => {
    it('should show an option added after a render, and a setting changed after it', () => {
      const cmd = new Command('f').addOption('-b, --beta').addOption('-a, --alpha')
      const first = cmd.renderHelp({ noColor: true })
      expect(first.indexOf('--alpha')).toBeLessThan(first.indexOf('--beta'))
      cmd.addOption('-c, --gamma', { description: 'added after the first render' })
      cmd.extendHelp((help) => {
        return (help.sortOptions = false)
      })
      const second = cmd.renderHelp({ noColor: true })
      expect(second).toContain('added after the first render')
      expect(second.indexOf('--beta')).toBeLessThan(second.indexOf('--alpha'))
    })

    it('should show a subcommand added after a render', () => {
      const root = new Command('f')
      root.renderHelp()
      root.addCommand('later')
      expect(root.renderHelp({ noColor: true })).toContain('later')
    })
  })
})
