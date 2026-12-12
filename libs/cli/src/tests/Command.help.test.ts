import { Command } from '../Command'
import { Help } from '../Help'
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

  describe(Command.prototype.helpConfiguration.name, () => {
    it('should call the callback with the Help of each render', () => {
      const cmd = new Command('test')
      const seen: Help[] = []
      cmd.helpConfiguration((help) => {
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
      const result = cmd.helpConfiguration(() => {})
      expect(result).toBe(cmd)
    })

    it('should handle helpConfiguration without callback', () => {
      const cmd = new Command('test')
      const result = cmd.helpConfiguration()
      expect(result).toBe(cmd)
      expect(cmd.renderHelp()).toContain('test')
    })

    it('should reach the subcommands, also those added before it', () => {
      const root = new Command('e')
      const sub = root.addCommand('sub').commands.sub
      root.helpConfiguration((help) => {
        help.usageDisplayOptionsAs = '[options]'
      })
      expect(root.renderHelp({ noColor: true }).split('\n')[0]).toBe('Usage: e [cmd] [options]')
      expect(sub.renderHelp({ noColor: true }).split('\n')[0]).toBe('Usage: e sub [options]')
    })

    it('should let a later setting win, and that of a subcommand over that of its parent', () => {
      const root = new Command('e')
        .helpConfiguration((help) => {
          return (help.usageDisplayOptionsAs = '[first]')
        })
        .helpConfiguration((help) => {
          return (help.usageDisplayOptionsAs = '[second]')
        })
      const sub = root.addCommand('sub').commands.sub.helpConfiguration((help) => {
        return (help.usageDisplayOptionsAs = '[sub]')
      })
      expect(root.renderHelp({ noColor: true })).toContain('[second]')
      expect(sub.renderHelp({ noColor: true })).toContain('e sub [sub]')
    })
  })

  describe(Command.prototype.setHelp.name, () => {
    class LoudHelp extends Help {
      override styleTitle(str: string): string {
        return str.toUpperCase()
      }
    }

    it('should render with the Help it makes, for the command and the commands below it', () => {
      const root = new Command('e')
      const sub = root.addCommand('sub').commands.sub
      expect(
        root.setHelp((cmd) => {
          return new LoudHelp(cmd)
        })
      ).toBe(root)
      expect(root.renderHelp({ noColor: true })).toContain('USAGE: e')
      expect(sub.renderHelp({ noColor: true })).toContain('USAGE: e sub')
    })

    it('should use that of the nearest command that has one, and still apply the settings', () => {
      const root = new Command('e')
        .setHelp((cmd) => {
          return new LoudHelp(cmd)
        })
        .helpConfiguration((help) => {
          return (help.usageDisplayOptionsAs = '[options]')
        })
      const sub = root.addCommand('sub').commands.sub.setHelp((cmd) => {
        return new Help(cmd)
      })
      const leaf = sub.addCommand('leaf').commands.leaf
      expect(leaf.renderHelp({ noColor: true })).toContain('Usage: e sub leaf [options]')
      expect(root.renderHelp({ noColor: true })).toContain('USAGE: e [cmd] [options]')
    })
  })

  describe('the help after the command changed', () => {
    it('should show an option added after a render, and a setting changed after it', () => {
      const cmd = new Command('f').addOption('-b, --beta').addOption('-a, --alpha')
      const first = cmd.renderHelp({ noColor: true })
      expect(first.indexOf('--alpha')).toBeLessThan(first.indexOf('--beta'))
      cmd.addOption('-c, --gamma', { description: 'added after the first render' })
      cmd.helpConfiguration((help) => {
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
