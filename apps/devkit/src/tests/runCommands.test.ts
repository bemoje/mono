import { Command } from '@bemoje/cli/Command'
import type { RunContext } from '@bemoje/cli/RunContext'
import { afterEach } from 'vitest'
import { applyColorRule } from '../lib/applyColorRule'
import { beforeEach } from 'vitest'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runCommands } from '../lib/runCommands'

const ESC = String.fromCharCode(27)

describe(runCommands.name, () => {
  const written: string[] = []
  const stdoutWrite = process.stdout.write
  const stderrWrite = process.stderr.write
  const isTTY = Object.getOwnPropertyDescriptor(process.stdout, 'isTTY')
  const colorsEnabled = colors.enabled
  const logger = {
    log: (...args: unknown[]) => {
      return process.stdout.write(`${args.join(' ')}\n`)
    },
  } as unknown as RunContext['logger']
  const cli = new Command('t')
    .addCommand('quiet', (cmd) => {
      return cmd.setSummary('s').setAction(async () => {})
    })
    .addCommand('loud', (cmd) => {
      return cmd.setSummary('s').setAction(async () => {
        process.stdout.write('line 1\n')
        process.stderr.write('line 2')
      })
    })
    .addCommand('fail', (cmd) => {
      return cmd.setSummary('s').setAction(async () => {
        throw new Error('boom')
      })
    })
    .addCommand('partial', (cmd) => {
      return cmd.setSummary('s').setAction(async () => {
        process.stderr.write('partial')
        throw new Error('boom')
      })
    })

  function setTerminal(isTerminal: boolean) {
    Object.defineProperty(process.stdout, 'isTTY', { value: isTerminal, configurable: true })
    applyColorRule({}, isTerminal)
  }

  beforeEach(() => {
    written.length = 0
    const record = (chunk: string | Uint8Array) => {
      written.push(String(chunk))
      return true
    }
    process.stdout.write = record as typeof process.stdout.write
    process.stderr.write = record as typeof process.stderr.write
  })

  afterEach(() => {
    process.stdout.write = stdoutWrite
    process.stderr.write = stderrWrite
    if (isTTY) {
      Object.defineProperty(process.stdout, 'isTTY', isTTY)
    } else {
      delete (process.stdout as { isTTY?: boolean }).isTTY
    }
    colors.enabled = colorsEnabled
  })

  it('should without a terminal print no STARTED line, no escape code, an OK line a step and the PASS line', async () => {
    setTerminal(false)
    await runCommands(cli, ['quiet', 'loud'], logger)
    expect(
      written.map((text) => {
        return text.replace(/[\d.]+ s/, 'N s')
      })
    ).toEqual(['quiet [OK] N s\n', 'line 1\n', 'line 2', 'loud [OK] N s\n', '[PASS] N s\n'])
    expect(written.join('')).not.toContain(ESC)
  })

  it('should on a terminal print STARTED without a line break, then erase it, then OK, when the step is silent', async () => {
    setTerminal(true)
    await runCommands(cli, ['quiet'], logger)
    expect(written).toEqual([
      expect.stringMatching(/quiet.*\[STARTED\]/),
      `${ESC}[1G`,
      `${ESC}[2K`,
      expect.stringContaining('[OK]'),
      expect.stringContaining('[PASS]'),
    ])
    expect(written[0]).toContain(ESC)
    expect(written[0]).not.toContain('\n')
  })

  it('should on a terminal turn the STARTED line of each of three silent steps in a row into its OK line, with no empty line left', async () => {
    setTerminal(true)
    await runCommands(cli, ['quiet', 'quiet', 'quiet'], logger)
    const erased = [`${ESC}[1G`, `${ESC}[2K`]
    const silentStep = [expect.stringContaining('[STARTED]'), ...erased, expect.stringContaining('[OK]')]
    expect(written).toEqual([...silentStep, ...silentStep, ...silentStep, expect.stringContaining('[PASS]')])
  })

  it('should on a terminal put a line break before the first output of a step, erase nothing and print OK below', async () => {
    setTerminal(true)
    await runCommands(cli, ['loud'], logger)
    expect(written).toEqual([
      expect.stringContaining('[STARTED]'),
      '\n',
      'line 1\n',
      'line 2',
      '\n',
      expect.stringContaining('[OK]'),
      expect.stringContaining('[PASS]'),
    ])
  })

  it('should on a terminal erase nothing when a step fails, start the error on a line of its own and restore the writes', async () => {
    setTerminal(true)
    const writes = [process.stdout.write, process.stderr.write]
    await expect(runCommands(cli, ['fail'], logger)).rejects.toThrow('boom')
    expect(written).toEqual([expect.stringContaining('[STARTED]'), '\n'])
    expect([process.stdout.write, process.stderr.write]).toEqual(writes)
  })

  it('should restore the writes when a step that wrote fails, and end the line it left open', async () => {
    setTerminal(true)
    const writes = [process.stdout.write, process.stderr.write]
    await expect(runCommands(cli, ['partial'], logger)).rejects.toThrow('boom')
    expect(written).toEqual([expect.stringContaining('[STARTED]'), '\n', 'partial', '\n'])
    expect([process.stdout.write, process.stderr.write]).toEqual(writes)
  })
})

describe(applyColorRule.name, () => {
  const colorsEnabled = colors.enabled
  afterEach(() => {
    colors.enabled = colorsEnabled
  })

  it('should follow the terminal and the person: NO_COLOR is off, FORCE_COLOR is on, a terminal or not', () => {
    expect(applyColorRule({}, false)).toBe(false)
    expect(applyColorRule({}, true)).toBe(true)
    expect(applyColorRule({ TERM: 'dumb' }, true)).toBe(false)
    expect(applyColorRule({ NO_COLOR: '1' }, true)).toBe(false)
    expect(applyColorRule({ NO_COLOR: '1', FORCE_COLOR: '1' }, true)).toBe(false)
    expect(applyColorRule({ FORCE_COLOR: '1' }, false)).toBe(true)
    expect(applyColorRule({ FORCE_COLOR: '0' }, true)).toBe(false)
  })

  it('should give colored lines on a terminal and plain lines in a pipe', () => {
    applyColorRule({}, true)
    expect(colors.green('x')).toContain(ESC)
    applyColorRule({}, false)
    expect(colors.green('x')).toBe('x')
  })
})
