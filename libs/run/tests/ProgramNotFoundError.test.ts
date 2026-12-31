import { ProgramNotFoundError } from '../src/ProgramNotFoundError'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { runProgram } from '../src/runProgram'
import { runProgramSync } from '../src/runProgramSync'

describe(ProgramNotFoundError.name, () => {
  it('should be what a run throws for a program that is not there, by its class and its name', () => {
    for (const run of [runProgram, runProgramSync]) {
      expect(() => {
        return run('no-such-program-of-run')
      }).toThrow(ProgramNotFoundError)
    }
    expect(new ProgramNotFoundError('gone').name).toBe('ProgramNotFoundError')
  })
})
