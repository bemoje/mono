import type { GateHow } from '../../src/commands/runGate'
import type { ScriptEnd } from '../../src/gates/watchScript'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { gateOutputOf } from '../../src/gates/gateOutput'
import { it } from 'vitest'
import { runGate } from '../../src/commands/runGate'
import { stepMarkText } from '@bemoje/devkit/src/lib/steps/stepMarks'
import { stripVTControlCharacters } from 'node:util'
import { vi } from 'vitest'

const RED = '\u001B[31m'
const PLAIN = '\u001B[39m'

/** An output with what it wrote to its screen and its log. */
function outputTo(screen: { isTerminal: boolean; isInFull: boolean }) {
  const written: string[] = []
  const logged: string[] = []
  const output = gateOutputOf({
    gate: 'precommit',
    screen: {
      isTerminal: screen.isTerminal,
      write: (text) => {
        written.push(text)
      },
    },
    isInFull: screen.isInFull,
    log: (line) => {
      logged.push(line)
    },
  })
  const shown = () => {
    return stripVTControlCharacters(written.join(''))
  }
  return { output, written, logged, shown }
}

const started = (step: string) => {
  return { step, state: 'started', limitMs: 1000 } as const
}

const ended = (step: string, state: 'passed' | 'failed') => {
  return { step, state, seconds: 1 } as const
}

const PIPE = { isTerminal: false, isInFull: false } as const

describe(gateOutputOf.name, () => {
  it('should show every line on a terminal as it comes, with a line for each step as it ends', () => {
    const { output, shown } = outputTo({ isTerminal: true, isInFull: true })
    output.marked(started('a'))
    output.printed('first')
    expect(shown()).toContain('first\n')
    output.marked(ended('a', 'passed'))
    output.marked(started('b'))
    output.printed('second')
    output.marked(ended('b', 'failed'))
    expect(shown()).toMatch(/first\n[^]*a \[OK\][^]*second\n[^]*b \[FAIL\]/)
  })

  it('should show a pipe one line a step and the lines no step printed', () => {
    const { output, shown } = outputTo(PIPE)
    output.printed('before')
    output.marked(started('a'))
    output.printed('hidden')
    output.marked(ended('a', 'passed'))
    output.printed('between')
    expect(shown()).toBe('before\na [OK] 1.0 s\nbetween\n')
  })

  it('should end a failed run in a pipe with the last 40 lines of the failed step and the path of the log', () => {
    const { output, shown } = outputTo(PIPE)
    const lines = Array.from({ length: 41 }, (_, i) => {
      return `line ${i + 1}`
    })
    output.marked(started('a'))
    lines.forEach(output.printed)
    output.marked(ended('a', 'failed'))
    output.failed({ log: 'the/log' })
    const printed = shown().trimEnd().split('\n')
    expect(printed).toEqual([
      'a [FAIL] 1.0 s',
      '--- the last lines of a:',
      ...lines.slice(1),
      'log: the/log',
      'gate failed: precommit',
    ])
  })

  it('should show every line in full in a pipe with --debug', async () => {
    const written: string[] = []
    const how: GateHow = {
      // Git cannot say the checkout, so nothing is recorded or logged on disk
      run: () => {
        throw new Error('no repository')
      },
      start: (_script, _flags, _cwd, { onLine }) => {
        const lines = [stepMarkText(started('a')), `${RED}inside${PLAIN}`, stepMarkText(ended('a', 'passed'))]
        lines.forEach(onLine)
        return { ended: Promise.resolve<ScriptEnd>({ exitCode: 0 }), stop: vi.fn(), letGo: vi.fn() }
      },
      isAlive: () => {
        return true
      },
      treeOf: () => {
        return ''
      },
      listen: () => {
        return () => {}
      },
      now: Date.now,
      warn: () => {},
      screen: {
        isTerminal: false,
        write: (text) => {
          written.push(text)
        },
      },
    }
    await runGate('precommit', ['--debug'], how)
    expect(written).toEqual(['inside\n', 'a [OK] 1.0 s\n'])
  })

  it('should give the log every line, plain', () => {
    const { output, logged } = outputTo(PIPE)
    output.printed(`${RED}before${PLAIN}`)
    output.marked(started('a'))
    output.printed(`${RED}hidden${PLAIN}`)
    output.marked(ended('a', 'failed'))
    output.failed({ why: `${RED}why${PLAIN}` })
    expect(logged).toEqual(['before', 'hidden', 'a [FAIL] 1.0 s', 'why', 'gate failed: precommit'])
  })
})
