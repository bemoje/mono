import type { Gate } from '../events/writtenEvent'
import type { StepMark } from '@bemoje/devkit/src/lib/steps/stepMarks'
import colors from 'ansi-colors'
import { stripVTControlCharacters } from 'node:util'

const LINES_OF_A_FAILED_STEP = 40
const ERASE_LINE = '\r\u001B[2K'

/** Where a gate prints: its stdout. */
export type Screen = { readonly isTerminal: boolean; readonly write: (text: string) => void }

/** What a gate prints of its script, to its screen and its log. */
export type GateOutput = {
  /** A line the script printed. */
  readonly printed: (line: string) => void
  /** A step started or ended. */
  readonly marked: (mark: StepMark) => void
  /** The lines that end a run that failed, with why when the gate itself failed it. */
  readonly failed: (end: { readonly why?: string; readonly log?: string }) => void
}

// The step that runs, or the one that failed, with what it printed last
type Step = { readonly name: string; readonly lastLines: string[] }

/**
 * In full every line is shown as it comes. Else a step is shown by one line as it ends, with what it printed only when
 * it failed: then its last lines. What no step printed is always shown. The log gets every line, plain.
 */
export function gateOutputOf(how: {
  readonly gate: Gate
  readonly screen: Screen
  readonly isInFull: boolean
  readonly log: (line: string) => void
}): GateOutput {
  const { gate, screen, isInFull, log } = how
  let step: Step | undefined
  let isStartLineOpen = false

  function show(line: string): void {
    if (isStartLineOpen) {
      screen.write('\n')
      isStartLineOpen = false
    }
    screen.write(`${screen.isTerminal ? line : stripVTControlCharacters(line)}\n`)
  }

  function say(line: string): void {
    log(stripVTControlCharacters(line))
    show(line)
  }

  function start(name: string): void {
    step = { name, lastLines: [] }
    if (screen.isTerminal) {
      screen.write(`${colors.dim(name)} ${colors.yellow.dim('[STARTED]')}`)
      isStartLineOpen = true
    }
  }

  function end(mark: Extract<StepMark, { state: 'passed' | 'failed' }>): void {
    if (isStartLineOpen) {
      screen.write(ERASE_LINE)
      isStartLineOpen = false
    }
    const state = mark.state === 'passed' ? colors.dim.green('[OK]') : colors.red('[FAIL]')
    say(`${mark.step} ${state} ${colors.gray(mark.seconds.toFixed(1))} ${colors.gray('s')}`)
    if (mark.state === 'passed') {
      step = undefined
    }
  }

  return {
    printed(line) {
      const plain = stripVTControlCharacters(line)
      log(plain)
      step?.lastLines.push(plain)
      if (step && step.lastLines.length > LINES_OF_A_FAILED_STEP) {
        step.lastLines.shift()
      }
      if (isInFull || !step) {
        show(line)
      }
    },
    marked(mark) {
      if (mark.state === 'started') {
        start(mark.step)
      } else {
        end(mark)
      }
    },
    failed({ why, log: path }) {
      if (step && !isInFull) {
        show(`--- the last lines of ${step.name}:`)
        step.lastLines.forEach(show)
      }
      if (why) {
        say(why)
      }
      if (path) {
        say(`log: ${path}`)
      }
      say(`gate failed: ${gate}`)
    },
  }
}
