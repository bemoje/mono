import { Command } from '@bemoje/cli/Command'
import type { RunContext } from '@bemoje/cli/RunContext'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import colors from 'ansi-colors'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { limitMsOfStep } from '../../src/lib/steps/limitMsOfStep'
import { markingStepReport } from '../../src/lib/steps/markingStepReport'
import { readStepMark } from '../../src/lib/steps/stepMarks'
import { runCommands } from '../../src/lib/runCommands'

const ESC = String.fromCharCode(27)

describe(runCommands.name, () => {
  const written: string[] = []
  const stdoutWrite = process.stdout.write
  const stderrWrite = process.stderr.write
  const isTTY = Object.getOwnPropertyDescriptor(process.stdout, 'isTTY')
  const colorsEnabled = colors.enabled
  const exitCode = process.exitCode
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
    .addCommand('code', (cmd) => {
      return cmd.setSummary('s').setAction(async () => {
        process.exitCode = 1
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
    colors.enabled = isTerminal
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
    process.exitCode = exitCode
  })

  it('should without a terminal print no STARTED line, no escape code, an OK line a step and the PASS line', async () => {
    setTerminal(false)
    await runCommands(cli, ['quiet', 'loud'], { logger })
    expect(
      written.map((text) => {
        return text.replace(/[\d.]+ s/, 'N s')
      })
    ).toEqual(['quiet [OK] N s\n', 'line 1\n', 'line 2', 'loud [OK] N s\n', '[PASS] N s\n'])
    expect(written.join('')).not.toContain(ESC)
  })

  it('should on a terminal print STARTED without a line break, then erase it, then OK, when the step is silent', async () => {
    setTerminal(true)
    await runCommands(cli, ['quiet'], { logger })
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
    await runCommands(cli, ['quiet', 'quiet', 'quiet'], { logger })
    const erased = [`${ESC}[1G`, `${ESC}[2K`]
    const silentStep = [expect.stringContaining('[STARTED]'), ...erased, expect.stringContaining('[OK]')]
    expect(written).toEqual([...silentStep, ...silentStep, ...silentStep, expect.stringContaining('[PASS]')])
  })

  it('should on a terminal put a line break before the first output of a step, erase nothing and print OK below', async () => {
    setTerminal(true)
    await runCommands(cli, ['loud'], { logger })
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
    await expect(runCommands(cli, ['fail'], { logger })).rejects.toThrow('boom')
    expect(written).toEqual([expect.stringContaining('[STARTED]'), '\n'])
    expect([process.stdout.write, process.stderr.write]).toEqual(writes)
  })

  it('should restore the writes when a step that wrote fails, and end the line it left open', async () => {
    setTerminal(true)
    const writes = [process.stdout.write, process.stderr.write]
    await expect(runCommands(cli, ['partial'], { logger })).rejects.toThrow('boom')
    expect(written).toEqual([expect.stringContaining('[STARTED]'), '\n', 'partial', '\n'])
    expect([process.stdout.write, process.stderr.write]).toEqual(writes)
  })

  const marks = () => {
    return written.flatMap((text) => {
      return readStepMark(text).mark ?? []
    })
  }

  it('should mark each step with its limit for a gate, in place of its OK line', async () => {
    setTerminal(false)
    await runCommands(cli, ['quiet', 'loud'], { logger, report: markingStepReport() })
    expect(marks()).toEqual([
      { step: 'quiet', state: 'started', limitMs: limitMsOfStep('quiet') },
      { step: 'quiet', state: 'passed', seconds: expect.any(Number) },
      { step: 'loud', state: 'started', limitMs: limitMsOfStep('loud') },
      { step: 'loud', state: 'passed', seconds: expect.any(Number) },
    ])
    expect(written.join('')).not.toContain('[OK]')
    expect(written.join('')).not.toContain('[PASS]')
  })

  it('should stop at a step that sets an exit code, as at one that throws', async () => {
    setTerminal(false)
    await runCommands(cli, ['code', 'loud'], { logger, report: markingStepReport() })
    expect(marks()).toMatchObject([
      { step: 'code', state: 'started' },
      { step: 'code', state: 'failed' },
    ])
    expect(written.join('')).not.toContain('line 1')
  })
})
