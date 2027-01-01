import { Command } from '../src/Command'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getCommandOptions } from '../src/getCommandOptions'
import { it } from 'vitest'
import { vi } from 'vitest'

describe(`${Command.name} inheritance`, () => {
  beforeEach(() => {
    vi.spyOn(console, 'info').mockImplementation(() => {})
    vi.spyOn(console, 'log').mockImplementation(() => {})
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
    process.exitCode = undefined
  })

  describe('what a parent gets after its subcommand', () => {
    it('should give the subcommand an option added to the parent later', () => {
      const root = new Command('c')
      const sub = root.addCommand('sub').commands.sub
      root.addOption('-v, --verbose')
      for (const argv of [
        ['sub', '-v'],
        ['-v', 'sub'],
      ]) {
        const result = root.parseArgv(argv)
        expect(result.cmd).toBe(sub)
        expect(result.errors).toBeUndefined()
        expect(result.opts).toEqual({ verbose: true })
      }
    })

    it('should give the subcommand the --version of a setVersion called later', () => {
      const root = new Command('c')
      root.addCommand('sub')
      root.setVersion('1.2.3')
      const result = root.parseArgv(['sub', '-V'])
      expect(result.errors).toBeUndefined()
      expect(result.optionAction?.name).toBe('version')
    })

    it('should run for the subcommand the action of an option added to the parent later', async () => {
      const action = vi.fn()
      const root = new Command('c')
      root.addCommand('sub').commands.sub.setAction(() => {})
      root.addOption('-v, --verbose', { action })
      await root.parseArgv(['sub', '-v']).execute()
      expect(action).toHaveBeenCalledTimes(1)
    })
  })

  describe('the options of a command', () => {
    it('should hold only the options added to that command', () => {
      const root = new Command('c').addOption('-v, --verbose')
      const sub = root.addCommand('sub').commands.sub.addOption('-f, --force')
      expect(
        sub.options.map((o) => {
          return o.name
        })
      ).toEqual(['force'])
      expect(
        getCommandOptions(sub).map((o) => {
          return o.name
        })
      ).toEqual(['help', 'verbose', 'force'])
    })

    it('should list the inherited options in the help of a subcommand', () => {
      const root = new Command('c').addOption('-v, --verbose')
      const sub = root.addCommand('sub').commands.sub
      expect(sub.renderHelp({ noColor: true })).toContain('-v, --[no-]verbose')
    })
  })

  describe('the action of an option', () => {
    it('should run for the command it was added on and below, and not above', async () => {
      const action = vi.fn()
      const root = new Command('c')
      const sub = root.addCommand('sub').commands.sub.addOption('-v, --verbose', { action })
      sub.addCommand('leaf').commands.leaf.setAction(() => {})
      expect(root.parseArgv(['-v']).optionAction).toBeUndefined()
      await root.parseArgv(['sub', 'leaf', '-v']).execute()
      expect(action).toHaveBeenCalledTimes(1)
    })
  })

  describe('an option name in use by an option that is not built-in', () => {
    it('should throw for a long name or a short flag of an ancestor', () => {
      const root = new Command('c').addOption('-a, --all')
      const leaf = root.addCommand('sub').commands.sub.addCommand('leaf').commands.leaf
      expect(() => {
        return leaf.addOption('-b, --all')
      }).toThrow('Option long name, --all already in use by: -a, --all')
      expect(() => {
        return leaf.addOption('-a, --any')
      }).toThrow('Option short name, -a already in use by: -a, --all')
    })

    it('should throw for a long name or a short flag of a descendant', () => {
      const root = new Command('c')
      root.addCommand('sub').commands.sub.addCommand('leaf').commands.leaf.addOption('-a, --all')
      expect(() => {
        return root.addOption('-b, --all')
      }).toThrow('Option long name, --all already in use by: -a, --all')
      expect(() => {
        return root.addOption('-a, --any')
      }).toThrow('Option short name, -a already in use by: -a, --all')
    })

    it('should not throw for an option of a sibling', () => {
      const root = new Command('c')
      root.addCommand('one').commands.one.addOption('-a, --all')
      expect(() => {
        return root.addCommand('two').commands.two.addOption('-a, --all')
      }).not.toThrow()
    })
  })

  describe('a built-in option', () => {
    it('should keep only its long name in a subcommand that takes its short flag', () => {
      const root = new Command('c')
      const sub = root.addCommand('sub').commands.sub.addOption('-h, --host <addr>', { defaultValue: 'localhost' })
      expect(
        getCommandOptions(root).find((o) => {
          return o.name === 'help'
        })?.flags
      ).toBe('-h, --help')
      expect(
        getCommandOptions(sub).find((o) => {
          return o.name === 'help'
        })?.flags
      ).toBe('--help')
      expect(root.parseArgv(['sub', '-h', 'example.org']).opts).toEqual({ host: 'example.org' })
      expect(root.parseArgv(['sub', '--help']).optionAction?.name).toBe('help')
    })

    it('should give way to an option of the parent with its short flag, added before or after', () => {
      const before = new Command('c').addOption('-V, --verbose')
      const subBefore = before.addCommand('sub').commands.sub.setVersion('1.0.0')
      expect(
        getCommandOptions(subBefore).find((o) => {
          return o.name === 'version'
        })?.flags
      ).toBe('--version')

      const after = new Command('c')
      const subAfter = after.addCommand('sub').commands.sub.setVersion('1.0.0')
      after.addOption('-V, --verbose')
      expect(
        getCommandOptions(subAfter).find((o) => {
          return o.name === 'version'
        })?.flags
      ).toBe('--version')
      expect(after.parseArgv(['sub', '-V']).opts).toEqual({ verbose: true })
    })

    it('should give way to an option of the parent with its long name, added after', () => {
      const root = new Command('c')
      const sub = root.addCommand('sub').commands.sub.setVersion('1.0.0')
      root.addOption('-n, --version <v>')
      const versions = getCommandOptions(sub).filter((o) => {
        return o.name === 'version'
      })
      expect(
        versions.map((o) => {
          return o.flags
        })
      ).toEqual(['-n, --version <v>'])
      const result = root.parseArgv(['sub', '--version', '2'])
      expect(result.optionAction).toBeUndefined()
      expect(result.opts).toEqual({ version: '2' })
    })

    it('should count once when two levels have it: the nearer one', () => {
      const root = new Command('c')
      const sub = root.addCommand('sub').commands.sub
      sub.setVersion('2.0.0')
      root.setVersion('1.0.0')
      expect(
        getCommandOptions(sub).filter((o) => {
          return o.name === 'version'
        })
      ).toHaveLength(1)
      expect(
        getCommandOptions(sub).find((o) => {
          return o.name === 'version'
        })
      ).toBe(sub.options[0])
    })

    it('should not be added by setVersion when the command already has a --version', () => {
      const root = new Command('c').setVersion('1.0.0')
      const sub = root.addCommand('sub').commands.sub.setVersion('2.0.0')
      expect(sub.options).toEqual([])
      expect(sub.version).toBe('2.0.0')
    })
  })
})
