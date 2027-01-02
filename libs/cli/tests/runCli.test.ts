import { Command } from '../src/Command'
import type { ICommand } from '../src/types/ICommand'
import { WriteStream } from 'node:tty'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import colors from 'ansi-colors'
import { completion } from '../src/completion'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { inspect } from 'node:util'
import { it } from 'vitest'
import { runCli } from '../src/runCli'
import { stripVTControlCharacters } from 'node:util'
import { vi } from 'vitest'

/** This plugin throws in its callback of `onSetup`. */
function failing<C extends ICommand>(cmd: C, pluginBuilder: { onSetup: (callback: () => void) => unknown }): C {
  pluginBuilder.onSetup(() => {
    throw new Error('No config')
  })
  return cmd
}

/** Creates an app, and a list of what it logs as errors. */
function create() {
  const errors: unknown[] = []
  const cli = new Command('app')
    .setLogger({
      ...console,
      error: (...args: unknown[]) => {
        return void errors.push(...args)
      },
    })
    .addOption('-D, --debug')
    .addCommand('add', (cmd) => {
      return cmd.addArgument('<n>').setAction((n) => {
        return Number(n) + 1
      })
    })
    .addCommand('fail', (cmd) => {
      return cmd.setAction(() => {
        throw new Error('It failed')
      })
    })
    .addCommand('text', (cmd) => {
      return cmd.setAction(() => {
        // eslint-disable-next-line no-throw-literal
        throw 'Just text'
      })
    })
  return { cli, errors }
}

// a real terminal tells by its color depth whether it shows colors
function fakeStdout(isTTY: boolean) {
  const getColorDepth = isTTY ? WriteStream.prototype.getColorDepth : undefined
  Object.assign(process.stdout, { isTTY, getColorDepth })
}

async function printHelp(): Promise<string> {
  const { cli } = create()
  const log = vi.fn()
  cli.setLogger({ ...console, log })
  await runCli(cli, { argv: ['--help'] })
  return String(log.mock.lastCall?.[0])
}

describe(runCli.name, () => {
  const argv = process.argv
  const { isTTY, getColorDepth } = process.stdout
  const colorsEnabled = colors.enabled

  beforeEach(() => {
    vi.stubEnv('FORCE_COLOR', undefined)
    vi.stubEnv('NO_COLOR', undefined)
    vi.stubEnv('NODE_DISABLE_COLORS', undefined)
    vi.stubEnv('TERM', 'xterm')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    colors.enabled = colorsEnabled
    Object.assign(process.stdout, { isTTY, getColorDepth })
    process.argv = argv
    process.exitCode = undefined
  })

  it('should run what the command line asks for, and give back what it returned', async () => {
    const { cli, errors } = create()
    const result = await runCli(cli, { argv: ['add', '1'] })
    expect(result).toBe(2)
    expect(errors).toEqual([])
    expect(process.exitCode).toBeUndefined()
  })

  it('should take the command line of the process when none is given', async () => {
    const { cli } = create()
    process.argv = ['node', 'app.js', 'add', '41']
    expect(await runCli(cli)).toBe(42)
  })

  it('should log the errors of a command line that is not valid in red, and set the exit code to 1', async () => {
    vi.stubEnv('FORCE_COLOR', '1')
    const { cli, errors } = create()
    expect(await runCli(cli, { argv: ['add'] })).toBeUndefined()
    expect(errors).toHaveLength(1)
    expect(stripVTControlCharacters(String(errors[0]))).toContain('Missing argument [0] <n>')
    expect(String(errors[0])).not.toBe(stripVTControlCharacters(String(errors[0])))
    expect(process.exitCode).toBe(1)
  })

  it.each<[string, boolean, NodeJS.ProcessEnv, boolean]>([
    ['on a terminal', true, {}, true],
    ['on a terminal with NO_COLOR', true, { NO_COLOR: '1' }, false],
    ['on a terminal with an empty NO_COLOR', true, { NO_COLOR: '' }, true],
    ['in a pipe', false, {}, false],
    ['in a pipe with FORCE_COLOR', false, { FORCE_COLOR: '1' }, true],
  ])('should %s print a help with or without color', async (_, isTerminal, env, isColored) => {
    for (const [name, value] of Object.entries(env)) {
      vi.stubEnv(name, value)
    }
    fakeStdout(isTerminal)
    colors.enabled = true
    const help = await printHelp()
    expect(help).toContain('--debug')
    expect(help !== stripVTControlCharacters(help)).toBe(isColored)
  })

  it('should leave the colors off that the program has turned off', async () => {
    fakeStdout(true)
    colors.enabled = false
    const help = await printHelp()
    expect(help).toBe(stripVTControlCharacters(help))
  })

  it('should leave how node inspects a value as it is', async () => {
    const before = inspect.defaultOptions.colors
    fakeStdout(true)
    await printHelp()
    expect(inspect.defaultOptions.colors).toBe(before)
  })

  it('should log the message of an error that is thrown, and set the exit code to 1, without throwing', async () => {
    const { cli, errors } = create()
    expect(await runCli(cli, { argv: ['fail'] })).toBeUndefined()
    expect(
      errors.map((error) => {
        return stripVTControlCharacters(String(error))
      })
    ).toEqual(['It failed'])
    expect(process.exitCode).toBe(1)
  })

  it('should log what is thrown and is no error as text', async () => {
    const { cli, errors } = create()
    await runCli(cli, { argv: ['text'] })
    expect(
      errors.map((error) => {
        return stripVTControlCharacters(String(error))
      })
    ).toEqual(['Just text'])
  })

  it('should say that the error is unknown where nothing is thrown that has a text', async () => {
    const { cli, errors } = create()
    cli.commands.fail.setAction(() => {
      // eslint-disable-next-line no-throw-literal
      throw null
    })
    await runCli(cli, { argv: ['fail'] })
    expect(stripVTControlCharacters(String(errors[0]))).toBe('Unknown error occurred.')
  })

  it('should log the error whole, with its stack, when stack says so by the options', async () => {
    const { cli, errors } = create()
    const stack = vi.fn((opts: { debug?: boolean }) => {
      return !!opts.debug
    })
    await runCli(cli, { argv: ['fail'], stack })
    expect(typeof errors[0]).toBe('string')
    await runCli(cli, { argv: ['fail', '-D'], stack })
    expect(errors[1]).toBeInstanceOf(Error)
    expect((errors[1] as Error).message).toBe('It failed')
    expect(stack).toHaveBeenLastCalledWith(expect.objectContaining({ debug: true }))
  })

  it('should log what the parsing throws with the logger of the CLI, and set the exit code to 1', async () => {
    const { cli, errors } = create()
    cli.use(failing)
    const stack = vi.fn(() => {
      return false
    })
    expect(await runCli(cli, { argv: ['fail'], stack })).toBeUndefined()
    expect(
      errors.map((error) => {
        return stripVTControlCharacters(String(error))
      })
    ).toEqual(['No config'])
    expect(stack).toHaveBeenLastCalledWith({})
    expect(process.exitCode).toBe(1)
  })

  it('should log nothing and leave the exit code where the shell asks for candidates, whatever fails', async () => {
    const broken = () => {
      const { cli, errors } = create()
      cli.use(failing)
      return { cli, errors }
    }
    const atTab = ['completion', 'candidates', '--at-tab', 'bash', '--', '']
    const { cli, errors } = broken()
    expect(await runCli(cli.use(completion()), { argv: atTab })).toBeUndefined()
    process.argv = ['node', 'app.js', ...atTab]
    const argv = () => {
      throw new Error('No words')
    }
    await runCli(cli, { argv })
    expect(errors).toEqual([])
    expect(process.exitCode).toBeUndefined()
    // an app without the plugin logs the error, and so does any other argv
    const { cli: without, errors: errorsWithout } = broken()
    await runCli(without, { argv: atTab })
    expect(errorsWithout).toHaveLength(1)
    const { cli: other, errors: errorsOfOther } = broken()
    await runCli(other.use(completion()), { argv: ['completion', 'bash'] })
    expect(errorsOfOther).toHaveLength(1)
    expect(process.exitCode).toBe(1)
  })

  it('should parse what argv makes of the words of the process', async () => {
    const { cli } = create()
    process.argv = ['node', 'app.js', '41']
    const argv = (words: string[]) => {
      return ['add', ...words]
    }
    expect(await runCli(cli, { argv })).toBe(42)
  })

  it('should log with the logger of the command that matched', async () => {
    const { cli, errors } = create()
    const own: unknown[] = []
    cli.commands.fail.setLogger({
      ...console,
      error: (error: unknown) => {
        return void own.push(error)
      },
    })
    await runCli(cli, { argv: ['fail'] })
    expect(own).toHaveLength(1)
    expect(errors).toEqual([])
  })
})
