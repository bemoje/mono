import { CommandLineError } from '../src/CommandLineError'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

describe(CommandLineError.name, () => {
  it('should have the errors, and a line of its message for each', () => {
    const error = new CommandLineError(['Unknown option `--x`', 'Missing argument [0] <file>'])
    expect(error).toBeInstanceOf(Error)
    expect(error.name).toBe('CommandLineError')
    expect(error.errors).toEqual(['Unknown option `--x`', 'Missing argument [0] <file>'])
    expect(error.message).toBe('Unknown option `--x`\nMissing argument [0] <file>')
  })
})
