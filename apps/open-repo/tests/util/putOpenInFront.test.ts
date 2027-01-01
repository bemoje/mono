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

describe(putOpenInFront.name, () => {
  it('should put open in front of a word that is no command', () => {
    expectOpenInFront(['mono'], ['mono', '--debug'], ['help'], [''])
  })

  it('should put open in front of no words, for the prompt', () => {
    expectOpenInFront([])
  })

  it('should leave a command line that starts with a command of the CLI as it is', () => {
    for (const { name } of commands) {
      expectUnchanged([name], [name, 'mono'])
    }
  })

  it('should leave a command line that starts with an alias of a command, as c of config, as it is', () => {
    const aliases = commands.flatMap((command) => {
      return command.aliases
    })
    expect(aliases).toContain('c')
    for (const alias of aliases) {
      expectUnchanged([alias, 'path'])
    }
  })

  it('should put open in front of a word that names a property of every object, as constructor', () => {
    expectOpenInFront(['constructor'], ['toString'], ['__proto__'])
  })

  it('should put open in front of options before a search, and of options alone, as --debug', () => {
    expectOpenInFront(['--debug', 'mono'], ['-D', 'mono'], ['--debug'], ['-D'], ['--unknown'])
  })

  it('should leave options before a command as they are', () => {
    expectUnchanged(['--debug', 'config', 'path'], ['-D', 'c', 'path'], ['--debug', 'open', 'config'])
  })

  it('should leave --help and --version without a word to the CLI', () => {
    expectUnchanged(['--help'], ['-h'], ['--version'], ['-v'], ['--debug', '--help'], ['--debug', '-v'])
  })

  it('should put open in front of --help and --version before a search, as after it', () => {
    expectOpenInFront(['--help', 'mono'], ['--version', 'mono'])
  })

  it('should put open in front of --, so that what follows it is a search, also the name of a command', () => {
    expectOpenInFront(['--'], ['--', 'mono'], ['--', 'config'], ['--debug', '--', '-x'])
  })
})
