import { Command } from '../src/Command'
import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import { runCli } from '../src/runCli'
import { stripVTControlCharacters } from 'node:util'
import { vi } from 'vitest'

/** A CLI whose logger keeps what is logged as an error. */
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

describe(runCli.name, () => {
  const argv = process.argv

  afterEach(() => {
    process.argv = argv
    process.exitCode = undefined
  })

  it('should run what the command line asks for, and give back what it returned', async () => {
    const { cli, errors } = create()
    const result = await runCli(cli, { argv: ['add', '1'] })
    expectTypeOf(result).toEqualTypeOf<number | undefined>()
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
    const { cli, errors } = create()
    expect(await runCli(cli, { argv: ['add'] })).toBeUndefined()
    expect(errors).toHaveLength(1)
    expect(stripVTControlCharacters(String(errors[0]))).toContain('Missing argument [0] <n>')
    expect(String(errors[0])).not.toBe(stripVTControlCharacters(String(errors[0])))
    expect(process.exitCode).toBe(1)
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
