import { Command } from '../../../src/Command'
import type { CommandLine } from '../../../src/lib/internal/CommandLine'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findCommandLineErrors } from '../../../src/lib/internal/findCommandLineErrors'
import { it } from 'vitest'

/** A command line with these values of options, and nothing else. */
function lineWith(values: Record<string, unknown>, rawNames: Record<string, string> = {}): CommandLine {
  return {
    options: [],
    values,
    positionals: [],
    args: [],
    given: new Set(),
    rawNames,
    valueErrors: [],
    invalid: new Set(),
  }
}

describe(findCommandLineErrors.name, () => {
  const cmd = new Command('test')

  it('should name an unknown option by its long name when it is not told how the flag was written', () => {
    expect(findCommandLineErrors(cmd, lineWith({ zz: true }))).toEqual(['Unknown option --zz'])
  })

  it('should name an unknown option as it was written when it is told', () => {
    expect(findCommandLineErrors(cmd, lineWith({ z: true }, { z: '-z' }))).toEqual(['Unknown option -z'])
  })

  it('should give undefined when nothing is wrong', () => {
    expect(findCommandLineErrors(cmd, lineWith({}))).toBeUndefined()
  })
})
