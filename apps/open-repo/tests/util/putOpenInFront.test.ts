import { cli } from '../../src/cli'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { putOpenInFront } from '../../src/util/putOpenInFront'
import { vi } from 'vitest'

await vi.hoisted(async () => {
  await (await import('../helpers/useTempAppData')).useTempAppData()
})

function expectOpenInFront(...commandLines: string[][]): void {
  for (const argv of commandLines) {
    expect(putOpenInFront(cli, argv), argv.join(' ')).toEqual(['open', ...argv])
  }
}

function expectUnchanged(...commandLines: string[][]): void {
  for (const argv of commandLines) {
    expect(putOpenInFront(cli, argv), argv.join(' ')).toEqual(argv)
  }
}

// the config command is there once the commands are complete
cli.renderHelp()
const commands = Object.values(cli.commands)

/** The words of a search that the command line runs by, with nothing put in front of it. */
function expectSearchAsItIs(...commandLines: string[][]): void {
  expectUnchanged(...commandLines)
  for (const argv of commandLines) {
    expect(cli.parseArgv([...argv]).cmd, argv.join(' ')).toBe(cli.commands.open)
  }
}

describe(putOpenInFront.name, () => {
  it('should put open in front of --help and --version before a search, as after it', () => {
    expectOpenInFront(
      ['--help', 'mono'],
      ['mono', '--help'],
      ['mono', '-h'],
      ['--version', 'mono'],
      ['mono', '-v']
    )
  })

  it('should leave --help and --version without a word to the CLI', () => {
    expectUnchanged(['--help'], ['-h'], ['--version'], ['-v'], ['--debug', '--help'], ['--debug', '-v'])
  })

  it('should leave any other search as it is, which runs by open already', () => {
    expectSearchAsItIs([], [''], ['mono'], ['mono', '--debug'], ['help'], ['--debug', 'mono'], ['-D', 'mono'])
    expectSearchAsItIs(['--debug'], ['-D'], ['--unknown'])
    expectSearchAsItIs(['constructor'], ['toString'], ['__proto__'])
    expectSearchAsItIs(['--'], ['--', 'mono'], ['--', 'config'], ['--debug', '--', '-x'], ['--', '--help'])
  })

  it('should leave a command line that names a command, by its name or an alias as c of config, as it is', () => {
    const names = commands.flatMap((command) => {
      return [command.name, ...command.aliases]
    })
    expect(names).toContain('c')
    for (const name of names) {
      expectUnchanged([name], [name, 'mono'], [name, '--help'], ['--debug', name, 'path'])
    }
  })
})
