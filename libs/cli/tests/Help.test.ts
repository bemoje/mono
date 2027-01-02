import type { Argument } from '../src/types/Argument'
import C from 'ansi-colors'
import { Command } from '../src/Command'
import { Help } from '../src/Help'
import type { ICommand } from '../src/types/ICommand'
import type { IHelp } from '../src/types/IHelp'
import type { Option } from '../src/types/Option'
import type { Options } from '../src/types/Options'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { recordSource } from './helpers/recordSource'
import { stripVTControlCharacters } from 'node:util'

function mockOption(overrides: Partial<Option> = {}): Option {
  return {
    type: 'boolean',
    flags: '-v, --verbose',
    short: 'v',
    long: 'verbose',
    name: 'verbose',
    description: 'Enable verbose mode',
    ...overrides,
  }
}

function mockArgument(overrides: Partial<Argument> = {}): Argument {
  return { usage: '<file>', name: 'file', description: 'File to process', required: true, ...overrides }
}

function mockCmd(overrides: Partial<ICommand> = {}): ICommand {
  const cmd = {
    name: 'test',
    aliases: [],
    description: 'A test command',
    examples: [],
    arguments: [],
    options: [],
    valueSources: [],
    commands: {},
    help: undefined as unknown as IHelp,
    ...overrides,
  } as ICommand
  Object.defineProperty(cmd, 'help', { value: new Help(cmd), writable: true })
  return cmd
}

// gives the lines of the help after the heading of the options
function optionLinesOf(cmd: ICommand, helpWidth = 80): string[] {
  const help = new Help(cmd).setSettings({ helpWidth })
  const lines = stripVTControlCharacters(help.render()).split('\n')
  return lines.slice(lines.indexOf('Options'))
}

describe(Help.name, () => {
  describe('constructor', () => {
    it('should make cmd non-enumerable', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      expect(Object.keys(help)).not.toContain('cmd')
    })

    it('should use process.stdout.columns when isTTY', () => {
      const origIsTTY = process.stdout.isTTY
      const origColumns = process.stdout.columns
      try {
        Object.defineProperty(process.stdout, 'isTTY', { value: true, configurable: true })
        Object.defineProperty(process.stdout, 'columns', { value: 120, configurable: true })
        const help = new Help(mockCmd())
        expect(help.helpWidth).toBe(120)
      } finally {
        Object.defineProperty(process.stdout, 'isTTY', { value: origIsTTY, configurable: true })
        Object.defineProperty(process.stdout, 'columns', { value: origColumns, configurable: true })
      }
    })

    it('should use 80 when not a TTY', () => {
      const origIsTTY = process.stdout.isTTY
      try {
        Object.defineProperty(process.stdout, 'isTTY', { value: undefined, configurable: true })
        const help = new Help(mockCmd())
        expect(help.helpWidth).toBe(80)
      } finally {
        Object.defineProperty(process.stdout, 'isTTY', { value: origIsTTY, configurable: true })
      }
    })
  })

  describe(Help.prototype.setSettings.name, () => {
    it('should set the settings given, leave the others, and return the help', () => {
      const help = new Help(mockCmd())
      expect(help.setSettings({ recursive: true, helpWidth: 50 })).toBe(help)
      expect([help.recursive, help.helpWidth, help.sortOptions]).toEqual([true, 50, true])
    })
  })

  describe(Help.prototype.visibleCommands.name, () => {
    it('should filter hidden commands', () => {
      const cmd = mockCmd({
        commands: {
          visible: mockCmd({ name: 'visible' }),
          hidden: mockCmd({ name: 'hidden', hideFromHelp: true }),
        },
      })
      const help = new Help(cmd)
      const result = help.visibleCommands()
      expect(result).toHaveLength(1)
      expect(result[0].name).toBe('visible')
    })

    it('should sort subcommands by name', () => {
      const cmd = mockCmd({ commands: { beta: mockCmd({ name: 'beta' }), alpha: mockCmd({ name: 'alpha' }) } })
      const help = new Help(cmd)
      const result = help.visibleCommands()
      expect(result[0].name).toBe('alpha')
      expect(result[1].name).toBe('beta')
    })

    it('should not sort when sortSubcommands is false', () => {
      const cmd = mockCmd({ commands: { beta: mockCmd({ name: 'beta' }), alpha: mockCmd({ name: 'alpha' }) } })
      const help = new Help(cmd)
      help.sortSubcommands = false
      const result = help.visibleCommands()
      expect(result[0].name).toBe('beta')
    })

    it('should sort the commands without a group first, then by group, then by name', () => {
      const cmd = mockCmd({
        commands: {
          d: mockCmd({ name: 'd', group: 'B' }),
          c: mockCmd({ name: 'c', group: 'A' }),
          b: mockCmd({ name: 'b' }),
          a: mockCmd({ name: 'a', group: 'A' }),
        },
      })
      expect(
        new Help(cmd).visibleCommands().map((c) => {
          return c.name
        })
      ).toEqual(['b', 'a', 'c', 'd'])
    })
  })

  describe('recursive', () => {
    function tree() {
      const root = new Command('root')
      root.addCommand('zed').commands.zed.setGroup('Z').setSummary('zed')
      const sub = root.addCommand('sub').commands.sub.setAliases('s').setSummary('sub') as Command
      sub
        .addCommand('deep')
        .commands.deep.setAliases('d')
        .setSummary('deep')
        .addCommand('deeper')
        .commands.deeper.setSummary('deeper')
      root.addCommand('beta').commands.beta.setSummary('beta')
      return root
    }

    it('should list every subcommand, indented, with the alias path of its ancestors', () => {
      const root = tree().extendHelp((help) => {
        return (help.recursive = true)
      })
      const commands = root.renderHelp({ noColor: true }).split('Commands\n')[1].split('\n').slice(0, 4)
      expect(commands).toEqual([
        '      | beta [opts]        beta',
        '  s   | sub [opts]         sub',
        '  s d |   deep [opts]      deep',
        '      |     deeper [opts]  deeper',
      ])
    })

    it('should put the name of an ancestor without an alias in the alias path', () => {
      const root = new Command('root').extendHelp((help) => {
        return (help.recursive = true)
      })
      ;(root.addCommand('beta').commands.beta as Command)
        .addCommand('kid')
        .commands.kid.setAliases('k')
        .setSummary('kid')
      expect(root.renderHelp({ noColor: true })).toContain('  beta k |   kid')
    })

    it('should list only the direct subcommands when not recursive', () => {
      const text = tree().renderHelp({ noColor: true })
      expect(text).not.toContain('deep')
    })

    it('should list the groups in the order of the commands when sortSubcommands is false', () => {
      const root = tree().extendHelp((help) => {
        return (help.sortSubcommands = false)
      })
      const headings = root
        .renderHelp({ noColor: true })
        .split('\n')
        .filter((line) => {
          return /^\S/.test(line)
        })
      expect(headings.slice(-2)).toEqual(['Z Commands', 'Commands'])
    })
  })

  describe(Help.prototype.commandGroup.name, () => {
    it('should be Commands for a command with no group, and the group in start case ending in Commands for one with', () => {
      const help = new Help(mockCmd())
      const heading = (group?: string) => {
        return help.commandGroup(mockCmd({ name: 'x', group }))
      }
      expect(heading()).toBe('Commands')
      expect(heading('gate')).toBe('Gate Commands')
      expect(heading('Dev:')).toBe('Dev Commands')
      expect(heading('my-checks')).toBe('My Checks Commands')
      expect(heading('Check Commands')).toBe('Check Commands')
    })
  })

  describe('the heading of an option group', () => {
    it('should be Options for an option with no group, and the group in start case ending in Options for one with', () => {
      const headings = (...groups: (string | undefined)[]) => {
        const options = groups.map((group, i) => {
          return mockOption({ name: `o${i}`, long: `o${i}`, flags: `--o${i}`, group })
        })
        return stripVTControlCharacters(new Help(mockCmd({ options })).render())
          .split('\n')
          .filter((line) => {
            return line.endsWith('Options')
          })
      }
      expect(headings(undefined)).toEqual(['Options'])
      expect(headings('network', 'Logging Options')).toEqual(['Network Options', 'Logging Options'])
    })
  })

  describe(Help.prototype.compareOptions.name, () => {
    it('should compare by short name', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const a = mockOption({ short: 'a', long: 'alpha' })
      const b = mockOption({ short: 'b', long: 'beta' })
      expect(help.compareOptions(a, b)).toBeLessThan(0)
    })

    it('should compare by long name when short is missing', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const a = mockOption({ short: '', long: 'alpha' })
      const b = mockOption({ short: '', long: 'beta' })
      expect(help.compareOptions(a, b)).toBeLessThan(0)
    })
  })

  describe(Help.prototype.visibleOptions.name, () => {
    it('should filter hidden options and sort', () => {
      const cmd = mockCmd({
        options: [
          mockOption({ short: 'b', long: 'beta', name: 'beta' }),
          mockOption({ short: 'a', long: 'alpha', name: 'alpha' }),
          mockOption({ short: 'h', long: 'hidden', name: 'hidden', hideFromHelp: true }),
        ],
      })
      const help = new Help(cmd)
      const result = help.visibleOptions()
      expect(result).toHaveLength(2)
      expect(result[0].name).toBe('alpha')
    })

    it('should call a replaced compareOptions as a method of the help', () => {
      class ReversedHelp extends Help {
        private readonly direction: number = -1

        override compareOptions(a: Option, b: Option): number {
          return this.direction * super.compareOptions(a, b)
        }
      }
      const cmd = mockCmd({
        options: [
          mockOption({ short: 'a', long: 'alpha', name: 'alpha' }),
          mockOption({ short: 'b', long: 'beta', name: 'beta' }),
        ],
      })
      expect(
        new ReversedHelp(cmd).visibleOptions().map(({ name }) => {
          return name
        })
      ).toEqual(['beta', 'alpha'])
    })

    it('should not sort when sortOptions is false', () => {
      const cmd = mockCmd({
        options: [
          mockOption({ short: 'b', long: 'beta', name: 'beta' }),
          mockOption({ short: 'a', long: 'alpha', name: 'alpha' }),
          mockOption({ short: 'h', long: 'hidden', name: 'hidden', hideFromHelp: true }),
        ],
      })
      const help = new Help(cmd)
      help.sortOptions = false
      const result = help.visibleOptions()
      expect(
        result.map((option) => {
          return option.name
        })
      ).toEqual(['beta', 'alpha'])
    })
  })

  describe(Help.prototype.visibleArguments.name, () => {
    it('should return all arguments', () => {
      const cmd = mockCmd({
        arguments: [
          mockArgument({ name: 'a', description: 'First' }),
          mockArgument({ name: 'b', description: '' }),
        ],
      })
      const help = new Help(cmd)
      expect(help.visibleArguments()).toHaveLength(2)
    })
  })

  describe(Help.prototype.subcommandTerm.name, () => {
    it('should format subcommand with alias, options, and args', () => {
      const sub = mockCmd({
        name: 'serve',
        aliases: ['s'],
        options: [mockOption()],
        arguments: [mockArgument({ usage: '<port>' })],
      })
      const cmd = mockCmd({ commands: { serve: sub } })
      const help = new Help(cmd)
      const result = help.subcommandTerm(sub)
      expect(result).toContain('s')
      expect(result).toContain('serve')
      expect(result).toContain('[opts]')
      expect(result).toContain('<port>')
    })

    it('should format subcommand without alias, options, or args', () => {
      const sub = mockCmd({ name: 'serve' })
      const cmd = mockCmd()
      const help = new Help(cmd)
      const result = help.subcommandTerm(sub)
      expect(result).toBe('serve')
    })

    it('should keep the column of the aliases for a subcommand without one, so that the names line up', () => {
      const serve = mockCmd({ name: 'serve', aliases: ['sv'] })
      const ts = mockCmd({ name: 'ts' })
      const help = new Help(mockCmd({ commands: { serve, ts } }))
      expect(help.subcommandTerm(serve)).toBe('sv | serve')
      expect(help.subcommandTerm(ts)).toBe('   | ts')
    })

    it('should have no column of aliases when no subcommand has one', () => {
      const serve = mockCmd({ name: 'serve' })
      const ts = mockCmd({ name: 'ts' })
      const help = new Help(mockCmd({ commands: { serve, ts } }))
      expect(help.subcommandTerm(serve)).toBe('serve')
      expect(help.subcommandTerm(ts)).toBe('ts')
    })
  })

  describe(Help.prototype.optionTerm.name, () => {
    it('should return flags', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      expect(help.optionTerm(mockOption({ flags: '-v, --verbose' }))).toBe('-v, --verbose')
    })

    it('should pad a term before its long flag to the widest of the options listed with it', () => {
      const help = new Help(mockCmd())
      const verbose = mockOption()
      const color = mockOption({ flags: '--color <when>', short: undefined, type: 'string' })
      const lines = mockOption({ flags: '-n, --lines', short: 'n' })
      expect(help.optionTerm(verbose, [verbose, lines])).toBe('-v, --verbose')
      expect(help.optionTerm(color, [color, lines])).toBe('    --color <when>')
      expect(help.optionTerm(lines, [verbose, lines])).toBe('-n, --lines')
    })

    it('should start the long flags of all groups in one column, the descriptions after the widest term', () => {
      const cmd = new Command('x')
        .addOption('-i, --interactive', { description: 'Prompt.' })
        .addOption('-l, --last', { description: 'Start with the last one.' })
        .addOption('--dry-run', { description: 'Change nothing.' })
        .addOption('-p, --port <n>', { group: 'network' })
      expect(optionLinesOf(cmd)).toEqual([
        'Options',
        '      --dry-run      Change nothing. (negate: --no-dry-run)',
        '  -h, --help         Display help information',
        '  -i, --interactive  Prompt. (negate: --no-interactive)',
        '  -l, --last         Start with the last one. (negate: --no-last)',
        '',
        'Network Options',
        '  -p, --port <n>',
        '',
      ])
    })

    it('should wrap a description below the column that the padded terms give it', () => {
      const cmd = new Command('x').addOption('-n, --line-numbers').addOption('-t, --text <globs>', {
        description: 'Globs that each must match the path of a file, and none with !.',
      })
      expect(optionLinesOf(cmd, 68)).toEqual([
        'Options',
        '  -h, --help          Display help information',
        '  -n, --line-numbers  (negate: --no-line-numbers)',
        '  -t, --text <globs>  Globs that each must match the path of a file,',
        '                      and none with !.',
        '',
      ])
    })

    it('should pad nothing in a list where every option has a short flag', () => {
      const cmd = new Command('x').addOption('-l, --last').addOption('-A, --absolute')
      expect(optionLinesOf(cmd)).toEqual([
        'Options',
        '  -A, --absolute  (negate: --no-absolute)',
        '  -h, --help      Display help information',
        '  -l, --last      (negate: --no-last)',
        '',
      ])
    })

    it('should start the long flag of an option without a short flag in the column of the others', () => {
      const cmd = new Command('x').addOption('--dry-run').addOption('-l, --last')
      expect(optionLinesOf(cmd)).toEqual([
        'Options',
        '      --dry-run  (negate: --no-dry-run)',
        '  -h, --help     Display help information',
        '  -l, --last     (negate: --no-last)',
        '',
      ])
    })
  })

  describe(Help.prototype.argumentTerm.name, () => {
    it('should return argument name', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      expect(help.argumentTerm(mockArgument({ name: 'file' }))).toBe('<file>')
    })
  })

  describe(Help.prototype.commandUsage.name, () => {
    it('should include parent path', () => {
      const parent = mockCmd({ name: 'parent' })
      const cmd = mockCmd({ name: 'child', parent })
      const help = new Help(cmd)
      expect(help.commandUsage()).toContain('parent child')
    })

    it('should include alias', () => {
      const cmd = mockCmd({ name: 'serve', aliases: ['s'] })
      const help = new Help(cmd)
      expect(help.commandUsage()).toContain('serve')
    })

    it('should include [cmd] when commands exist', () => {
      const cmd = mockCmd({ commands: { sub: mockCmd({ name: 'sub' }) } })
      const help = new Help(cmd)
      expect(help.commandUsage()).toContain('[cmd]')
    })

    it('should not include [cmd] when no commands exist', () => {
      const cmd = mockCmd({ commands: {} })
      const help = new Help(cmd)
      expect(help.commandUsage()).not.toContain('[cmd]')
    })

    it('should include [opts] when options exist', () => {
      const cmd = mockCmd({ options: [mockOption()] })
      const help = new Help(cmd)
      expect(help.commandUsage()).toContain('[opts]')
    })

    it('should format required arg', () => {
      const cmd = mockCmd({ arguments: [mockArgument({ name: 'file', required: true, variadic: false })] })
      const help = new Help(cmd)
      expect(help.commandUsage()).toContain('<file>')
    })

    it('should format required variadic arg', () => {
      const cmd = mockCmd({ arguments: [mockArgument({ name: 'files', required: true, variadic: true })] })
      const help = new Help(cmd)
      expect(help.commandUsage()).toContain('<files...>')
    })

    it('should format optional arg', () => {
      const cmd = mockCmd({ arguments: [mockArgument({ name: 'file', required: false, variadic: false })] })
      const help = new Help(cmd)
      expect(help.commandUsage()).toContain('[file]')
    })

    it('should format optional variadic arg', () => {
      const cmd = mockCmd({ arguments: [mockArgument({ name: 'files', required: false, variadic: true })] })
      const help = new Help(cmd)
      expect(help.commandUsage()).toContain('[files...]')
    })
  })

  describe(Help.prototype.commandDescription.name, () => {
    it('should return description', () => {
      const cmd = mockCmd({ description: 'My command' })
      const help = new Help(cmd)
      expect(help.commandDescription()).toBe('My command')
    })

    it('should start with the summary, and go on with the description, which says the rest', () => {
      const both = mockCmd({ summary: 'Lint the code.', description: 'Errors only.\nWith --fix, repair.' })
      expect(new Help(both).commandDescription()).toBe('Lint the code.\n\nErrors only.\nWith --fix, repair.')
      const alone = mockCmd({ summary: 'Lint the code.', description: '' })
      expect(new Help(alone).commandDescription()).toBe('Lint the code.')
    })

    it('should include aliases when present', () => {
      const cmd = mockCmd({ description: 'My command', aliases: ['mc', 'm'] })
      const help = new Help(cmd)
      const result = help.commandDescription()
      expect(result).toContain('Aliases: mc, m')
      expect(result).toContain('My command')
    })
  })

  describe(Help.prototype.subcommandDescription.name, () => {
    it('should return summary when available', () => {
      const sub = mockCmd({ summary: 'Short summary', description: 'Long description' })
      const cmd = mockCmd()
      const help = new Help(cmd)
      expect(help.subcommandDescription(sub)).toBe('Short summary')
    })

    it('should return first line of description when multiline', () => {
      const sub = mockCmd({ description: 'First line\nSecond line' })
      const cmd = mockCmd()
      const help = new Help(cmd)
      expect(help.subcommandDescription(sub)).toBe('First line')
    })

    it('should return description for single-line description without summary', () => {
      const sub = mockCmd({ summary: undefined, description: 'Single line' })
      const cmd = mockCmd()
      const help = new Help(cmd)
      expect(help.subcommandDescription(sub)).toBe('Single line')
    })
  })

  describe(Help.prototype.optionAsShown.name, () => {
    it('should give the option as it is, and be what the description is made from', () => {
      const help = new Help(mockCmd())
      const option = mockOption({ type: 'string', description: 'Mode' })
      expect(help.optionAsShown(option)).toBe(option)
      help.optionAsShown = (own) => {
        return { ...own, choices: ['a'] }
      }
      expect(help.optionDescription(option)).toBe('Mode (choices: a)')
    })
  })

  describe(Help.prototype.optionDescription.name, () => {
    it('should return plain description', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      expect(help.optionDescription(mockOption({ type: 'string', description: 'Help text' }))).toBe('Help text')
    })

    it('should include choices', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const result = help.optionDescription(mockOption({ description: 'Choose', choices: ['a', 'b'] }))
      expect(result).toContain('choices: a, b')
    })

    it('should truncate choices when more than 5', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const result = help.optionDescription(
        mockOption({ description: 'Pick', choices: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] })
      )
      expect(result).toContain('choices: a, b, c, d, e, ...')
      expect(result).not.toContain('f')
    })

    it('should include default value', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const result = help.optionDescription(mockOption({ description: 'Output', defaultValue: '/tmp' }))
      expect(result).toContain('default: /tmp')
    })

    it('should use defaultValueDescription when provided', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const result = help.optionDescription(
        mockOption({ description: 'Output', defaultValue: '/tmp', defaultValueDescription: 'temp dir' })
      )
      expect(result).toContain('default: temp dir')
    })

    it('should skip empty array as defaultValue', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const result = help.optionDescription(mockOption({ description: 'Tags', defaultValue: [] }))
      expect(result).not.toContain('default:')
    })

    it('should say defaultValueDescription also of a value that shows nothing', () => {
      const help = new Help(mockCmd())
      for (const defaultValue of [false, [], undefined]) {
        const option = mockOption({ type: 'string', defaultValue, defaultValueDescription: 'on Windows' })
        expect(help.optionDescription(option)).toBe('Enable verbose mode (default: on Windows)')
      }
    })

    it('should name the source of a default, and show none that a source hides', () => {
      const described = (values: Options, option: Partial<Option>, hidesValue?: boolean) => {
        const source = recordSource('config', values, { hidesValue })
        const help = new Help(mockCmd({ valueSources: [source] }))
        return help.optionDescription(mockOption({ type: 'string', description: '', ...option }))
      }
      const port = { name: 'port', long: 'port', defaultValue: '80', defaultValueDescription: 'eighty' }
      expect(described({ port: '5' }, port)).toBe('(default: 5 from config)')
      expect(described({}, port)).toBe('(default: eighty)')
      expect(described({ port: '5' }, port, true)).toBe('(default: from config)')
      const flag = { name: 'color', long: 'color', type: 'boolean' as const }
      expect(described({ color: false }, flag, true)).toBe('(negate: --no-color)')
      expect(described({ tags: [] }, { name: 'tags', long: 'tags', variadic: true })).toBe('')
    })

    it('should name each source of a list that adds, and show no value when one hides it', () => {
      const sources = (hidesValue: boolean) => {
        return [
          recordSource('environment', { tags: ['e'] }, { hidesValue }),
          recordSource('config', { tags: ['c'] }),
        ]
      }
      const tags = mockOption({
        type: 'string',
        description: '',
        long: 'tags',
        name: 'tags',
        variadic: true,
        addsToDefault: true,
      })
      const described = (hidesValue: boolean) => {
        return new Help(mockCmd({ valueSources: sources(hidesValue) })).optionDescription(tags)
      }
      expect(described(false)).toBe('(default: [c,e] from config and environment, adds to the default)')
      expect(described(true)).toBe('(default: from config and environment, adds to the default)')
    })

    it('should say last how a flag is turned off', () => {
      const color = mockOption({ long: 'color', description: 'Colors.', defaultValue: true })
      expect(new Help(mockCmd()).optionDescription(color)).toBe('Colors. (default: true, negate: --no-color)')
    })

    it('should not say it of a builtin flag, one with an action, or an option that takes a value', () => {
      const help = new Help(mockCmd())
      for (const option of [{ builtin: true }, { action: () => {} }, { type: 'string' as const }]) {
        expect(help.optionDescription(mockOption(option))).toBe('Enable verbose mode')
      }
    })

    it('should not say it of a flag where another option has that name', () => {
      const cmd = new Command('x').addOption('--color').addOption('--no-color')
      expect(optionLinesOf(cmd).slice(1, 4)).toEqual([
        '      --color',
        '  -h, --help      Display help information',
        '      --no-color  (negate: --no-no-color)',
      ])
    })

    it('should return empty string when description is undefined and no extra info', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const result = help.optionDescription(mockOption({ type: 'string', description: undefined }))
      expect(result).toBe('')
    })
  })

  describe(Help.prototype.argumentDescription.name, () => {
    it('should return plain description', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      expect(help.argumentDescription(mockArgument({ description: 'File path' }))).toBe('File path')
    })

    it('should include choices', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const result = help.argumentDescription(mockArgument({ description: 'Mode', choices: ['dev', 'prod'] }))
      expect(result).toContain('choices: dev, prod')
    })

    it('should truncate choices when more than 5', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const result = help.argumentDescription(
        mockArgument({ description: 'Pick', choices: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] })
      )
      expect(result).toContain('choices: a, b, c, d, e, ...')
      expect(result).not.toContain('f')
    })

    it('should include default value', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const result = help.argumentDescription(mockArgument({ description: 'Port', defaultValue: '3000' }))
      expect(result).toContain('default: 3000')
    })

    it('should write a backslash of a default as it is, as of a path and a regex', () => {
      const help = new Command('x')
        .addOption('--dir <dir>', { defaultValue: 'C:\\a', required: false })
        .addOption('--ignore [regexes...]', { defaultValue: ['\\.tmp$', 'b'] })
        .renderHelp({ noColor: true })
      expect(help).toContain('default: C:\\a')
      expect(help).toContain('default: [\\.tmp$,b]')
    })

    it('should use defaultValueDescription when provided', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const result = help.argumentDescription(
        mockArgument({ description: 'Port', defaultValue: '3000', defaultValueDescription: 'default port' })
      )
      expect(result).toContain('default: default port')
    })

    it('should skip empty array as defaultValue', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const result = help.argumentDescription(mockArgument({ description: 'Tags', defaultValue: [] }))
      expect(result).not.toContain('default:')
    })

    it('should return only extra info when no description', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const result = help.argumentDescription(mockArgument({ description: '', defaultValue: '3000' }))
      expect(result).toBe('(default: 3000)')
    })

    it('should return empty string when description is undefined and no extra info', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const result = help.argumentDescription(mockArgument({ description: undefined as unknown as string }))
      expect(result).toBe('')
    })
  })

  describe(Help.prototype.formatItemList.name, () => {
    it('should return empty for no items', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      expect(help.formatItemList('Options:', [])).toEqual([])
    })

    it('should return heading with items', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const result = help.formatItemList('Options:', ['  -v  verbose'])
      expect(result).toHaveLength(3)
      expect(result[2]).toBe('')
    })
  })

  describe(Help.prototype.groupItems.name, () => {
    it('should group items by group key', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const items = [mockOption({ name: 'a', group: 'A' }), mockOption({ name: 'b', group: 'B' })]
      const result = help.groupItems(items, items, (o) => {
        return o.group ?? 'default'
      })
      expect(result.size).toBe(2)
      expect(result.get('A')).toHaveLength(1)
    })

    it('should handle visible item with group not in unsorted', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const unsorted = [mockOption({ name: 'a', group: 'A' })]
      const visible = [mockOption({ name: 'a', group: 'A' }), mockOption({ name: 'c', group: 'C' })]
      const result = help.groupItems(unsorted, visible, (o) => {
        return o.group ?? 'default'
      })
      expect(result.has('C')).toBe(true)
      expect(result.get('C')).toHaveLength(1)
    })
  })

  describe(Help.prototype.displayWidth.name, () => {
    it('should return length for plain text', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      expect(help.displayWidth('hello')).toBe(5)
    })

    it('should ignore ANSI escape codes', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      expect(help.displayWidth('\x1b[31mhello\x1b[0m')).toBe(5)
    })
  })

  describe(Help.prototype.preformatted.name, () => {
    it('should return true for preformatted text', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      expect(help.preformatted('line1\n  indented')).toBe(true)
    })

    it('should return false for non-preformatted text', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      expect(help.preformatted('no newline')).toBe(false)
    })
  })

  describe(Help.prototype.formatItem.name, () => {
    it('should return indented term when no description', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      expect(help.formatItem('--verbose', 10, '')).toBe('  --verbose')
    })

    it('should wrap long descriptions', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      help.helpWidth = 50
      const longDesc =
        'A very long description that should definitely wrap around because it exceeds the available width'
      const result = help.formatItem('--out', 5, longDesc)
      expect(result).toContain('\n')
    })

    it('should not wrap preformatted descriptions', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      help.helpWidth = 80
      const result = help.formatItem('--out', 5, 'Line 1\n  indented line')
      expect(result).toContain('Line 1\n')
      expect(result).toContain('indented line')
    })

    it('should not wrap when remaining width < minWidthToWrap', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      help.helpWidth = 20
      help.minWidthToWrap = 40
      const result = help.formatItem('--verbose', 10, 'Some description text here')
      expect(result).toContain('Some description text here')
    })
  })

  describe(Help.prototype.boxWrap.name, () => {
    it('should return as-is when width < minWidthToWrap', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      expect(help.boxWrap('text', 10)).toBe('text')
    })

    it('should handle empty lines', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const result = help.boxWrap('line1\n\nline3', 80)
      expect(result).toBe('line1\n\nline3')
    })

    it('should wrap long lines', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const longText = 'word1 word2 word3 word4 word5 word6 word7 word8 word9 word10 word11 word12'
      const result = help.boxWrap(longText, 40)
      expect(result).toContain('\n')
    })

    it('should go on at the indent of a line that is wrapped', () => {
      const help = new Help(mockCmd())
      // after the indent, a width of 40 has room for 7 words of 5 characters
      expect(help.boxWrap(`  ${'word '.repeat(8)}last`, 40)).toBe(`  ${'word '.repeat(6)}word\n  word last`)
      const styled = `\u001B[90m  ${'word '.repeat(8)}last\u001B[39m`
      expect(help.boxWrap(styled, 40)).toBe(`\u001B[90m  ${'word '.repeat(6)}word\n  word last\u001B[39m`)
    })
  })

  describe(Help.prototype.fitToWidth.name, () => {
    const truncating = () => {
      return new Help(mockCmd()).setSettings({ truncateOrWrap: 'truncate', minWidthToWrap: 10 })
    }

    it('should wrap, by default', () => {
      const help = new Help(mockCmd())
      const text = `${'word '.repeat(10)}last`
      expect(help.truncateOrWrap).toBe('wrap')
      expect(help.fitToWidth(text, 40)).toBe(help.boxWrap(text, 40))
    })

    it('should cut each line that is too long, ending it in " ..."', () => {
      expect(truncating().fitToWidth('short\nsome info about it', 16)).toBe('short\nsome info ab ...')
    })

    it('should not end the text before the ellipsis in whitespace', () => {
      expect(truncating().fitToWidth('some info  about', 15)).toBe('some info ...')
      expect(truncating().fitToWidth(`${' '.repeat(14)}x`, 10)).toBe(' ...')
    })

    it('should keep the style codes, so that a style that is cut still ends', () => {
      const help = truncating()
      expect(help.fitToWidth('\u001B[90msome info about it\u001B[39m', 16)).toBe(
        '\u001B[90msome info ab ...\u001B[39m'
      )
      expect(help.fitToWidth('some info ab\u001B[1mout it\u001B[22m', 16)).toBe(
        'some info ab ...\u001B[1m\u001B[22m'
      )
    })

    it('should leave it as it is when the width is less than minWidthToWrap', () => {
      expect(truncating().fitToWidth('some info about it', 9)).toBe('some info about it')
    })

    it('should cut the lines of a description that is laid out by hand, keeping them', () => {
      const help = truncating().setSettings({ helpWidth: 30 })
      expect(help.formatItem('--out', 5, 'Line 1\n  an indented line that is long')).toBe(
        '  --out  Line 1\n           an indented lin ...'
      )
    })
  })

  describe(Help.prototype.styleUsage.name, () => {
    it('should style different usage parts', () => {
      const cmd = mockCmd({
        commands: { sub: mockCmd({ name: 'sub' }) },
        options: [mockOption()],
        arguments: [mockArgument({ name: 'req', required: true }), mockArgument({ name: 'opt', required: false })],
      })
      const help = new Help(cmd)
      const usage = help.commandUsage()
      const styled = help.styleUsage(usage)
      expect(typeof styled).toBe('string')
      expect(styled.length).toBeGreaterThan(0)
    })
  })

  describe(Help.prototype.styleSubcommandTerm.name, () => {
    it('should style subcommand term with opts and args', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const result = help.styleSubcommandTerm('serve [opts] <port> [host]')
      expect(result).toContain('serve')
      expect(result).toContain('[opts]')
    })

    it('should style alias prefix green when term contains pipe separator', () => {
      const cmd = mockCmd()
      const help = new Help(cmd)
      const result = help.styleSubcommandTerm('s | serve [opts]')
      expect(result).toContain('|')
      expect(result).toContain('serve')
    })

    it('should color the name alone cyan, not the options and arguments after it', () => {
      const help = new Help(mockCmd())
      expect(help.styleSubcommandTerm('s |   serve [opts] <port>')).toBe(
        `${C.green('s')} ${C.dim.gray('|')}   ${C.cyan('serve')} ${C.dim('[opts]')} ${C.dim('<port>')}`
      )
      expect(help.styleSubcommandTerm('serve [opts]')).toBe(`${C.cyan('serve')} ${C.dim('[opts]')}`)
    })
  })

  describe(Help.prototype.styleOptionTerm.name, () => {
    const styled = (term: string): string => {
      const { enabled } = C
      C.enabled = true
      try {
        return new Help(mockCmd()).styleOptionTerm(term)
      } finally {
        C.enabled = enabled
      }
    }

    it('should dim what the option takes, as a subcommand term dims its arguments', () => {
      expect(styled('-t, --text [regexes...]')).toBe('-t, --text \u001B[2m[regexes...]\u001B[22m')
      expect(styled('    --save-preset <name>')).toBe('    --save-preset \u001B[2m<name>\u001B[22m')
    })

    it('should leave a term that takes nothing as it is', () => {
      expect(styled('-h, --help')).toBe('-h, --help')
    })

    it('should start the descriptions in one column, whatever is styled in the terms', () => {
      const cmd = mockCmd({
        options: [
          mockOption({ flags: '-i, --interactive', short: 'i', long: 'interactive' }),
          mockOption({ type: 'string', flags: '-t, --text <regex>', short: 't', long: 'text', argName: 'regex' }),
        ],
      })
      const { enabled } = C
      C.enabled = true
      try {
        const lines = stripVTControlCharacters(new Help(cmd).render()).split('\n')
        expect(lines).toContain('  -i, --interactive   Enable verbose mode (negate: --no-interactive)')
        expect(lines).toContain('  -t, --text <regex>  Enable verbose mode')
      } finally {
        C.enabled = enabled
      }
    })
  })

  describe('longest* methods', () => {
    it('longestSubcommandAliasLength should return 0 for no commands', () => {
      const help = new Help(mockCmd())
      expect(help.longestSubcommandAliasLength()).toBe(0)
    })

    it('longestSubcommandAliasLength should return alias length', () => {
      const cmd = mockCmd({
        commands: {
          serve: mockCmd({ name: 'serve', aliases: ['s'] }),
          build: mockCmd({ name: 'build', aliases: [] }),
        },
      })
      const help = new Help(cmd)
      expect(help.longestSubcommandAliasLength()).toBe(1)
    })

    it('longestSubcommandTermLength should measure terms', () => {
      const cmd = mockCmd({
        commands: { serve: mockCmd({ name: 'serve' }), buildSomething: mockCmd({ name: 'build-something' }) },
      })
      const help = new Help(cmd)
      expect(help.longestSubcommandTermLength()).toBeGreaterThan(0)
    })

    it('longestOptionTermLength should measure option flags', () => {
      const cmd = mockCmd({ options: [mockOption({ flags: '-v, --verbose' })] })
      const help = new Help(cmd)
      expect(help.longestOptionTermLength()).toBeGreaterThan(0)
    })

    it('longestArgumentTermLength should measure argument names', () => {
      const cmd = mockCmd({ arguments: [mockArgument({ name: 'filename', description: 'The file' })] })
      const help = new Help(cmd)
      expect(help.longestArgumentTermLength()).toBeGreaterThan(0)
    })
  })

  describe(Help.prototype.styleAncestorPath.name, () => {
    it('should style all of the path but its last part, and leave the path as it was given', () => {
      const help = new Help(mockCmd())
      const segments = ['a', 'b', 'c']
      const style = (text: string) => {
        return `<${text}>`
      }
      expect(help.styleAncestorPath(segments, style)).toBe('<a b> c')
      expect(help.styleAncestorPath(['c'], style)).toBe('c')
      expect(segments).toEqual(['a', 'b', 'c'])
    })
  })

  describe(Help.prototype.padWidth.name, () => {
    it('should return max of all longest term lengths', () => {
      const cmd = mockCmd({
        options: [mockOption({ flags: '-v, --verbose' })],
        arguments: [mockArgument({ name: 'file', description: 'The file' })],
        commands: { sub: mockCmd({ name: 'sub' }) },
      })
      const help = new Help(cmd)
      expect(help.padWidth()).toBeGreaterThan(0)
    })
  })

  describe('style pass-through methods', () => {
    it('should pass through text', () => {
      const help = new Help(mockCmd())
      expect(help.styleDescriptionText('desc')).toContain('desc')
      expect(help.styleOptionText('opt')).toBe('opt')
      expect(help.styleArgumentText('arg')).toBe('arg')
      expect(help.styleSubcommandText('sub')).toBe('sub')
      expect(help.styleCommandText('cmd')).toBe('cmd')
    })

    it('should apply styling', () => {
      const help = new Help(mockCmd())
      expect(typeof help.styleTitle('Title')).toBe('string')
      expect(typeof help.styleCommandDescription('desc')).toBe('string')
      expect(typeof help.styleOptionDescription('desc')).toBe('string')
      expect(typeof help.styleSubcommandDescription('desc')).toBe('string')
      expect(typeof help.styleArgumentDescription('desc')).toBe('string')
      expect(typeof help.styleOptionTerm('-v')).toBe('string')
      expect(typeof help.styleArgumentTerm('file')).toBe('string')
    })
  })

  describe(Help.prototype.render.name, () => {
    it('should render minimal command', () => {
      const help = new Help(mockCmd({ name: 'app', description: '' }))
      const output = help.render()
      expect(output).toContain('Usage')
      expect(output).toContain('app')
    })

    it('should render command with description', () => {
      const help = new Help(mockCmd({ name: 'app', description: 'My application' }))
      const output = help.render()
      expect(output).toContain('My application')
    })

    it('should render full command with args, opts, and subcommands', () => {
      const cmd = mockCmd({
        name: 'app',
        description: 'Full app',
        arguments: [mockArgument({ name: 'input', description: 'Input file' })],
        options: [mockOption({ flags: '-v, --verbose', description: 'Verbose' })],
        commands: {
          serve: mockCmd({ name: 'serve', description: 'Start server', summary: 'Start' }),
          build: mockCmd({ name: 'build', description: 'Build project', summary: 'Build' }),
        },
      })
      const help = new Help(cmd)
      const output = help.render()
      expect(stripVTControlCharacters(output).split('\n')).toEqual(
        expect.arrayContaining(['Arguments', 'Options', 'Commands'])
      )
    })

    it('should render with option groups', () => {
      const cmd = mockCmd({
        name: 'app',
        options: [
          mockOption({
            short: 'v',
            long: 'verbose',
            name: 'verbose',
            flags: '-v, --verbose',
            group: 'Debug',
            description: 'Verbose',
          }),
          mockOption({
            short: 'q',
            long: 'quiet',
            name: 'quiet',
            flags: '-q, --quiet',
            group: 'Debug',
            description: 'Quiet',
          }),
        ],
      })
      const help = new Help(cmd)
      const output = help.render()
      expect(stripVTControlCharacters(output).split('\n')).toContain('Debug Options')
    })

    it('should render with command groups', () => {
      const cmd = mockCmd({
        name: 'app',
        commands: {
          serve: mockCmd({ name: 'serve', summary: 'Start server', group: 'Dev' }),
          build: mockCmd({ name: 'build', summary: 'Build project', group: 'Build' }),
        },
      })
      const help = new Help(cmd)
      const output = help.render()
      expect(stripVTControlCharacters(output).split('\n')).toEqual(
        expect.arrayContaining(['Dev Commands', 'Build Commands'])
      )
    })
  })

  describe('the examples', () => {
    /**
     * Creates an app with a subcommand serve, which has a subcommand watch, and with a hidden subcommand debug. Each
     * has an example.
     */
    const tree = () => {
      return new Command('app')
        .addOption('-v, --verbose', { description: 'Verbose' })
        .addExample('-v', 'Verbosely.')
        .addCommand('serve', (serve) => {
          return serve
            .addExample('--port 80', 'Serves on 80.')
            .addExample('')
            .addCommand('watch', (watch) => {
              return watch.addExample('src', 'Watches src.')
            })
        })
        .addCommand('debug', (debug) => {
          return debug.setHideFromHelp().addExample('', 'Hidden.')
        })
    }

    it('should give those of the command, then of each visible command below it, after the names from the root', () => {
      const cli = tree()
      expect(new Help(cli).commandExamples()).toEqual([
        ['app -v', 'Verbosely.'],
        ['app serve --port 80', 'Serves on 80.'],
        ['app serve', undefined],
        ['app serve watch src', 'Watches src.'],
      ])
      const serve = cli.commands.serve
      expect(new Help(serve).commandExamples()).toEqual([
        ['app serve --port 80', 'Serves on 80.'],
        ['app serve', undefined],
        ['app serve watch src', 'Watches src.'],
      ])
    })

    it('should list them last, each command line in green, what it does in gray', () => {
      const output = new Help(
        new Command('app')
          .addCommand('serve', (serve) => {
            return serve
          })
          .addExample('-v', 'Verbosely.')
      ).render()
      expect(output.indexOf('Examples')).toBeGreaterThan(output.indexOf('Commands'))
      expect(output.trimEnd().split('\n').slice(-2)).toEqual([
        C.yellow('Examples'),
        `  ${'app -v'}  ${C.gray('Verbosely.')}`,
      ])
    })

    it('should line up what they do, in a column after the longest command line', () => {
      expect(tree().renderHelp({ noColor: true }).split('Examples\n')[1]).toBe(
        [
          '  app -v               Verbosely.',
          '  app serve --port 80  Serves on 80.',
          '  app serve',
          '  app serve watch src  Watches src.',
          '',
        ].join('\n')
      )
    })

    it('should wrap what an example does below where it starts', () => {
      const help = new Help(
        new Command('app').addExample('-v', 'one two three four five six seven eight nine ten')
      )
      help.helpWidth = 52
      expect(stripVTControlCharacters(help.render()).split('Examples\n')[1]).toBe(
        ['  app -v  one two three four five six seven eight', '          nine ten', ''].join('\n')
      )
    })

    it('should not be there without examples', () => {
      expect(
        new Help(
          new Command('app').addCommand('serve', (serve) => {
            return serve
          })
        ).render()
      ).not.toContain('Examples')
    })
  })

  describe('a command that changes after its Help was made', () => {
    it('should show in what the Help gives next: nothing is kept from the last time', () => {
      const cmd = mockCmd({ options: [mockOption()] })
      const help = new Help(cmd)
      expect(help.visibleOptions()).toHaveLength(1)
      const widthBefore = help.padWidth()
      cmd.options.push(
        mockOption({ flags: '-o, --output-directory <path>', short: 'o', long: 'output-directory' })
      )
      expect(help.visibleOptions()).toHaveLength(2)
      expect(help.padWidth()).toBeGreaterThan(widthBefore)
      help.sortOptions = false
      expect(
        help.visibleOptions().map((o) => {
          return o.short
        })
      ).toEqual(['v', 'o'])
    })
  })

  describe('a command with a default subcommand', () => {
    const app = new Command('app')
      .setSummary('An app.')
      .addCommand('search', (cmd) => {
        return cmd
          .setHideFromHelp()
          .setSummary('Search.')
          .addArgument('[words...]', { description: 'What to look for.' })
          .addOption('-t, --text', { description: 'In the text.' })
          .addExample('foo', 'Look for foo.')
      })
      .addCommand('index')
      .setDefaultCommand('search')

    it('should list what the default takes, as what the command takes', () => {
      const help = app.renderHelp({ noColor: true })
      expect(help).toContain('Usage app [cmd] [opts] [words...]')
      expect(help).toContain('An app.\n\nSearch.')
      expect(help).toContain('What to look for.')
      expect(help).toContain('-t, --text')
      expect(help).toContain('app foo')
      expect(help).not.toContain('app search')
    })
  })
})
