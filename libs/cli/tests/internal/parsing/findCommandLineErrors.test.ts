import { Command } from '../../../src/Command'
import type { ParsedCommandLine } from '../../../src/internal/parsing/ParsedCommandLine'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findCommandLineErrors } from '../../../src/internal/parsing/findCommandLineErrors'
import { it } from 'vitest'

/** Creates a parsed command line that has only these values of options. */
function lineWith(
  values: Record<string, unknown>,
  unknownMessages: Record<string, string> = {}
): ParsedCommandLine {
  return {
    options: [],
    values,
    args: [],
    argumentValues: [],
    parsedNames: new Set(),
    unknownMessages,
    valueErrors: [],
    invalid: new Set(),
  }
}

describe(findCommandLineErrors.name, () => {
  const cmd = new Command('test')

  it('should name an unknown option by its long name when it is not told how the flag was written', () => {
    expect(findCommandLineErrors(cmd, lineWith({ zz: true }))).toEqual(['Unknown option --zz'])
  })

  it('should say of an unknown option what it is told of it', () => {
    expect(findCommandLineErrors(cmd, lineWith({ z: true }, { z: 'Unknown option -z' }))).toEqual([
      'Unknown option -z',
    ])
  })

  it('should give undefined when nothing is wrong', () => {
    expect(findCommandLineErrors(cmd, lineWith({}))).toBeUndefined()
  })
})
