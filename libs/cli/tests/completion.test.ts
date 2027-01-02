import { AWKWARD_CHOICES } from './helpers/completionApp'
import { Command } from '../src/Command'
import type { CompletionApi } from '../src/types/CompletionApi'
import { afterEach } from 'vitest'
import assert from 'node:assert'
import { completion } from '../src/completion'
import { completionApp } from './helpers/completionApp'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { vi } from 'vitest'

/**
 * Gives the texts of the candidates for what was typed after the name of the app. The last word of the line is the item
 * at the cursor.
 */
function offered(line: string, cli: { plugins: { completion: CompletionApi } } = app()) {
  return cli.plugins.completion.candidates(line.split(' ')).map(({ text }) => {
    return text
  })
}

function app() {
  return new Command('app')
    .setVersion('1.0.0')
    .use(completion())
    .addOption('-v, --verbose', { description: 'Say more.' })
    .addCommand('s | search', (cmd) => {
      return cmd
        .setHideFromHelp()
        .addOption('-e, --ext [exts...]', { choices: ['.ts', '.md', '-x'] })
        .addOption('-m, --mode <mode>', { required: false, choices: ['fast', 'safe'] })
        .addOption('-d, --depth <n>', { required: false, type: 'number', choices: [1, 2] })
        .addOption('-c, --color', { description: 'Color.' })
        .addOption('-o, --open [editor]', { implicitValue: 'code', choices: ['code', 'vim'] })
        .addOption('--cwd [dir]')
        .addOption('--secret <s>', { required: false, hideFromHelp: true, choices: ['x'] })
    })
    .addCommand('i | index', (cmd) => {
      return cmd.setSummary('Build the index.')
    })
    .addCommand('config', (cmd) => {
      return cmd.addCommand('edit')
    })
    .addCommand('internal', (cmd) => {
      return cmd.setHideFromHelp()
    })
    .setDefaultCommand('search')
}

describe(completion.name, () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('examples', () => {
    expect(() => {
      const cli = new Command('app').use(completion()).addCommand('deploy')
      assert.deepStrictEqual(cli.plugins.completion.candidates(['dep']), [{ text: 'deploy', description: '' }])
    }).not.toThrow()
  })

  describe('subcommands', () => {
    it('should offer them for no words at all', () => {
      const cli = new Command('app').use(completion()).addCommand('deploy')
      expect(cli.plugins.completion.candidates([])).toEqual(cli.plugins.completion.candidates(['']))
      expect(cli.plugins.completion.candidates([])).toContainEqual({ text: 'deploy', description: '' })
    })

    it('should offer the names of those the help shows, no alias, with their summary', () => {
      expect(offered('')).toEqual(['completion', 'config', 'index'])
      expect(app().plugins.completion.candidates(['ind'])).toEqual([
        { text: 'index', description: 'Build the index.' },
      ])
      expect(offered('i')).toEqual(['index'])
    })

    it('should offer those of the command that the words reach, past options and by an alias', () => {
      expect(offered('config ')).toEqual(['edit'])
      expect(offered('--verbose config ')).toEqual(['edit'])
      expect(offered('-v config e')).toEqual(['edit'])
      expect(offered('completion ')).toEqual(['install', 'print', 'uninstall'])
    })

    it('should offer none where the word would not be read as one', () => {
      // an argument of the default subcommand, and the name of no subcommand
      expect(offered('src ')).toEqual([])
      expect(offered('config nope ')).toEqual([])
      // the value of an option, and one more value of a list
      expect(offered('--cwd ')).toEqual([])
      expect(offered('--ext .ts c')).toEqual([])
      // an option of the default subcommand, which the other subcommands do not
      // have
      expect(offered('-c ')).toEqual([])
      expect(offered('-c config e')).toEqual([])
      // everything after `--` is an argument
      expect(offered('-- ')).toEqual([])
      expect(offered('config -- ')).toEqual([])
    })

    it('should offer none after what ends the options of a command', () => {
      const cli = new Command('app').use(completion()).addCommand('run', (cmd) => {
        return cmd.setFirstArgumentEndsOptions().setUnknownOptionsAsArguments().addOption('--dry')
      })
      expect(offered('run --', cli).sort()).toEqual(['--dry', '--help'])
      expect(offered('run node --', cli)).toEqual([])
      expect(offered('run --nope --', cli)).toEqual([])
    })
  })

  describe('flags', () => {
    it('should offer the long flags the help shows, own and inherited, for a word that starts with a dash', () => {
      const flags = [
        '--color',
        '--cwd',
        '--depth',
        '--ext',
        '--help',
        '--mode',
        '--open',
        '--verbose',
        '--version',
      ]
      expect(offered('--').sort()).toEqual(flags)
      expect(offered('-').sort()).toEqual(flags)
      expect(offered('index --v')).toEqual(['--verbose', '--version'])
      expect(offered('--se')).toEqual([])
      expect(offered('-c')).toEqual([])
    })

    it('should offer --no- where it is read, once --no is typed', () => {
      expect(offered('--n')).toEqual([])
      expect(offered('--no').sort()).toEqual(['--no-color', '--no-open', '--no-verbose'])
      expect(offered('--no-c')).toEqual(['--no-color'])
    })

    it('should offer no flag where the value of an option is due', () => {
      expect(offered('--mode --')).toEqual([])
      expect(offered('-vm --')).toEqual([])
      // an option that may be typed without its value
      expect(offered('--open --c')).toEqual(['--color', '--cwd'])
      // an option with a list that has a value already
      expect(offered('--ext .ts --mo')).toEqual(['--mode'])
    })

    it('should say of a flag what the help says', () => {
      expect(app().plugins.completion.candidates(['--color'])).toEqual([
        { text: '--color', description: 'Color. (negate: --no-color)', term: '-c, --color' },
      ])
    })

    it('should name a flag for a menu as the help does, and a negation by itself', () => {
      const terms = app()
        .plugins.completion.candidates(['--no'])
        .map(({ text, term }) => {
          return [text, term]
        })
      expect(terms).toContainEqual(['--no-color', undefined])
      expect(app().plugins.completion.candidates(['--cw'])[0].term).toBe('    --cwd [dir]')
    })
  })

  describe('values', () => {
    it('should offer the choices after the option, by any of its flags', () => {
      expect(offered('--mode ')).toEqual(['fast', 'safe'])
      expect(offered('search -m s')).toEqual(['safe'])
      expect(offered('-cm ')).toEqual(['fast', 'safe'])
      expect(offered('--depth ')).toEqual(['1', '2'])
      expect(offered('--open ')).toEqual(['code', 'vim'])
    })

    it('should offer them after --long=, also of a list after its earlier values', () => {
      expect(offered('--mode=')).toEqual(['--mode=fast', '--mode=safe'])
      expect(offered('--mode=s')).toEqual(['--mode=safe'])
      expect(offered('--ext .ts ')).toEqual(['.ts', '.md'])
      // a value that starts with a dash is offered only after =
      expect(offered('--ext=')).toEqual(['--ext=.ts', '--ext=.md', '--ext=-x'])
    })

    it('should offer none of an option that has no choices, is hidden, or takes no value', () => {
      expect(offered('--cwd ')).toEqual([])
      expect(offered('--cwd=')).toEqual([])
      expect(offered('--color=')).toEqual([])
      expect(offered('--secret ')).toEqual([])
      expect(offered('--secret=')).toEqual([])
      expect(offered('--nope=')).toEqual([])
    })

    it('should offer the choices that the help shows, also those an extension gives', () => {
      const cli = app().extendHelp((help) => {
        const asShown = help.optionAsShown.bind(help)
        help.optionAsShown = (option) => {
          return option.long === 'cwd' ? { ...asShown(option), choices: ['src', ''] } : asShown(option)
        }
      })
      expect(offered('--cwd ', cli)).toEqual(['src'])
    })
  })

  describe('arguments', () => {
    const cli = new Command('app')
      .use(completion())
      .addCommand('install', (cmd) => {
        return cmd
          .addArgument('<shell>', { description: 'The shell.', choices: ['bash', 'pwsh', '-x'] })
          .addArgument('[parts...]', { choices: ['all', 'some'] })
          .addOption('-y, --yes')
          .addOption('--to <file>', { required: false })
      })
      .addCommand('list', (cmd) => {
        return cmd.addArgument('[what]', { choices: ['all', 'install', 'i'] })
      })
      .addCommand('i | index')
      .addCommand('free', (cmd) => {
        return cmd.addArgument('[name]')
      })

    it('should offer the choices of the argument that the word would be, past options', () => {
      expect(offered('install ', cli)).toEqual(['bash', 'pwsh'])
      expect(offered('install -y p', cli)).toEqual(['pwsh'])
      expect(offered('install --to x ', cli)).toEqual(['bash', 'pwsh'])
      expect(cli.plugins.completion.candidates(['install', 'b'])).toEqual([
        { text: 'bash', description: 'The shell.' },
      ])
    })

    it('should offer those of a list after its earlier values, and none past the last argument', () => {
      expect(offered('install bash ', cli)).toEqual(['all', 'some'])
      expect(offered('install bash all ', cli)).toEqual(['all', 'some'])
      expect(offered('list all ', cli)).toEqual([])
      expect(offered('free ', cli)).toEqual([])
    })

    it('should offer them after -- too, where also one with a dash is read', () => {
      expect(offered('install -- ', cli)).toEqual(['bash', 'pwsh', '-x'])
      expect(offered('install -- -', cli)).toEqual(['-x'])
      expect(offered('install -- bash s', cli)).toEqual(['some'])
    })

    it('should offer none of the default command that would be read as a command', () => {
      const withDefault = cli.setDefaultCommand('list')
      expect(offered('', withDefault)).toEqual(['completion', 'free', 'index', 'install', 'list', 'all'])
    })
  })

  describe('the commands', () => {
    /** Gives what the app logs for a command line. */
    const loggedBy = async (cli: Command<[], {}, {}, { completion: CompletionApi }>, words: string) => {
      const log = vi.fn()
      await cli
        .setLogger({ ...console, log })
        .parseArgv(words.split(' '))
        .execute()
      return log.mock.calls
    }

    it('should print the script of a shell, for the name and the aliases of the app', async () => {
      const cli = new Command('app').setAliases('ap').use(completion())
      for (const shell of ['powershell', 'bash'] as const) {
        const script = [[cli.plugins.completion.script(shell)]]
        expect(await loggedBy(cli, `completion print ${shell}`)).toEqual(script)
        // an earlier version printed the script with this command
        expect(await loggedBy(cli, `completion ${shell}`)).toEqual(script)
      }
      expect(cli.plugins.completion.script('powershell')).toContain("-CommandName 'app', 'ap' -ScriptBlock")
      expect(cli.plugins.completion.script('bash')).toMatch(
        /\ncomplete -o default -F _app_completion -- 'app' 'ap'$/
      )
      expect(cli.parseArgv(['completion', 'print', 'fish']).errors).toHaveLength(1)
    })

    it('should add what the app adds to the script, and say of the command what the app says', async () => {
      const cli = new Command('app').use(
        completion({
          addedScript: (shell) => {
            return `# more of ${shell}`
          },
          summary: 'Set up the shell.',
          description: ['Both.'],
        })
      )
      const plain = new Command('app').use(completion()).plugins.completion
      expect(await loggedBy(cli, 'completion print bash')).toEqual([[`# more of bash\n${plain.script('bash')}`]])
      const help = cli.parseArgv(['completion']).cmd.renderHelp({ noColor: true })
      expect(help).toContain('Set up the shell.')
      expect(help).toContain('Both.')
    })

    it('should keep the former name, hidden, with what printed and installed the script', async () => {
      const cli = new Command('app').use(completion({ formerName: 'shell' }))
      for (const shell of ['powershell', 'bash'] as const) {
        expect(await loggedBy(cli, `shell ${shell}`)).toEqual([[cli.plugins.completion.script(shell)]])
      }
      expect(cli.renderHelp({ noColor: true })).not.toContain('shell')
      expect(cli.plugins.completion.candidates([''])).toEqual([expect.objectContaining({ text: 'completion' })])
      expect(cli.plugins.completion.candidates(['sh'])).toEqual([])
      expect(cli.parseArgv(['shell', 'install', 'bash']).errors).toBeUndefined()
      expect(new Command('app').use(completion()).parseArgv(['shell']).errors).toBeDefined()
    })

    it('should quote a name, and make that of a function from it', () => {
      const cli = new Command("my-app's").use(completion())
      expect(cli.plugins.completion.script('powershell')).toContain("-CommandName 'my-app''s'")
      expect(cli.plugins.completion.script('bash')).toContain("_my_app_s_completion -- 'my-app'\\''s'")
    })

    it('should not read a name as a part of the script', () => {
      const cli = new Command('__PROGRAM__;ran;__NAMES__').use(completion())
      expect(cli.plugins.completion.script('powershell')).toContain("-CommandName '__PROGRAM__;ran;__NAMES__' ")
      expect(cli.plugins.completion.script('bash')).toContain("(command -- '__PROGRAM__;ran;__NAMES__' ")
    })

    it('should write a name for PowerShell in ASCII, and with no quote that ends it early', () => {
      const script = new Command('\u00e9\u2019; echo ran; \u2019')
        .use(completion())
        .plugins.completion.script('powershell')
      expect(script).toMatch(/^[\n -~]+$/)
      expect(script).toContain(
        "-CommandName ([System.Uri]::UnescapeDataString('%C3%A9%E2%80%99%3B%20echo%20ran%3B%20%E2%80%99')) -ScriptBlock"
      )
    })

    it('should quote a name in the line of the profile where it is not one plain word', () => {
      const lineOf = (shell: string, name: string) => {
        const cli = new Command(name).use(completion())
        return cli.parseArgv(['completion', 'print']).cmd.renderHelp({ noColor: true }).split(`${shell}, `)[1]
      }
      expect(lineOf('bash', "my app's")).toContain(
        `command -v 'my app'\\''s' >/dev/null && eval "$('my app'\\''s' completion print bash)"`
      )
      expect(lineOf('PowerShell', "my app's")).toContain(
        "(Get-Command 'my app''s' -ErrorAction SilentlyContinue) { & 'my app''s' completion print powershell |"
      )
      // Windows PowerShell reads a profile in a code page, in which this letter
      // can become a quote
      const name = "([System.Uri]::UnescapeDataString('%D1%91'))"
      expect(lineOf('PowerShell', '\u0451')).toContain(
        `(Get-Command ${name} -ErrorAction SilentlyContinue) { & ${name} completion print powershell |`
      )
    })

    it('should say the lines of the profiles in the help, unwrapped, and leave out what is for a program', () => {
      const help = (...words: string[]) => {
        return app().parseArgv(words).cmd.renderHelp({ noColor: true })
      }
      expect(help('completion', 'print')).toContain(
        'command -v app >/dev/null && eval "$(app completion print bash)"'
      )
      expect(help('completion', 'print')).toContain(
        'if (Get-Command app -ErrorAction SilentlyContinue) { app completion print powershell | Out-String | Invoke-Expression }'
      )
      expect(help('completion')).not.toContain('candidates')
      expect(help('completion')).not.toMatch(/^ +(bash|powershell)/m)
    })

    /** Gives what the command that the scripts call writes to stdout for this argv. */
    async function written(words: string[], cli = completionApp()) {
      const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true)
      await cli.parseArgv(['completion', 'candidates', '--at-tab', ...words]).execute()
      const texts = write.mock.calls.map(([text]) => {
        return String(text)
      })
      write.mockRestore()
      return texts.join('')
    }

    const hex = (word: string) => {
      return `x${Buffer.from(word).toString('hex')}`
    }

    it('should write a line a candidate: text and description percent-encoded, a tab between', async () => {
      expect(await written(['bash', '--', 'deploy', '--color'])).toBe(
        `--color\t${encodeURIComponent("Color 'it' in full. (negate: --no-color)")}\n`
      )
      const lines = (await written(['bash', '--', 'deploy', '--value', ''])).trimEnd().split('\n')
      expect(
        lines.map((line) => {
          return decodeURIComponent(line.split('\t')[0])
        })
      ).toEqual([...AWKWARD_CHOICES])
    })

    it('should read the words of PowerShell from hex, and those of bash without their quotes', async () => {
      const fast = 'fast\tHow.\n'
      expect(await written(['powershell', ...['deploy', '--mode', 'f'].map(hex)])).toBe(fast)
      expect(await written(['powershell', ...['nothing', ''].map(hex)])).toBe('')
      expect(await written(['bash', '--', 'dep\\loy', `'--mode'`, '"f'])).toBe(fast)
      expect(await written(['bash', '--', 'deploy', '--value', `"say \\"`])).toBe(
        `${encodeURIComponent('say "hi"')}\t\n`
      )
    })

    it('should answer without any middleware, and for a command line that is wrong', async () => {
      const middleware = vi.fn()
      const cli = completionApp().addMiddleware(middleware).addOption('--token <token>')
      expect(await written(['bash', '--', 'des'], cli as never)).toBe('destroy\t\n')
      expect(middleware).not.toHaveBeenCalled()
    })

    it('should write nothing and not fail, whatever fails', async () => {
      const cli = completionApp().extendHelp(() => {
        throw new Error('broken')
      })
      expect(await written(['bash', '--', ''], cli)).toBe('')
      expect(await written(['fish', '--', ''])).toBe('')
      expect(process.exitCode).toBeUndefined()
    })

    // the scripts of an earlier version give no width, and would take a third
    // field for a part of the description
    it('should write what a menu shows as a third field, where the width of the menu is given', async () => {
      const words = ['deploy', '--mo'].map(hex)
      expect(await written(['powershell', '--menu-width', '80', ...words])).toBe(
        `--mode\t${encodeURIComponent('How. (choices: fast, safe)')}\t${encodeURIComponent(
          '-m, --mode <mode>  How. (choices: fast, safe)'
        )}\n`
      )
      // a terminal that does not say its width gives 0, and gets the third
      // field too
      expect((await written(['powershell', '--menu-width', '0', ...words])).split('\t')).toHaveLength(3)
      expect((await written(['powershell', ...words])).split('\t')).toHaveLength(2)
    })
  })
})
