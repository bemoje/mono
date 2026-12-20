import { describe } from 'vitest'
import { it } from 'vitest'
import { runGate } from '../commands/runGate'

describe(runGate.name, () => {
  describe('what it starts', () => {
    it.todo('should start scripts/<gate>.sh of the root of the checkout, in that root, with the flags as given')
    it.todo('should start nothing for a word that is no gate, print the usage line and give exit code 2')
  })

  describe('what it records', () => {
    it.todo(
      'should record the start in the database of the main checkout: the gate, the branch, the checkout, its pid and the time'
    )
    it.todo('should record the start from a worktree in the database of the main checkout')
    it.todo('should record no branch on a detached HEAD')
    it.todo('should record the end with the exit code of the script')
    it.todo('should record the end with no exit code when a signal ended the script')
    it.todo(
      'should record the end with no exit code at SIGINT, SIGTERM or SIGHUP, and not again when the script ends'
    )
    it.todo(
      'should send SIGTERM and SIGHUP on to the script, and not SIGINT, which the script got from the terminal'
    )
    it.todo('should record the end with exit code 1 when the script cannot start, and throw its error')
  })

  describe('the exit code', () => {
    it.todo('should give the exit code of the script')
    it.todo('should give 128 and the number of the signal that ended the script: 130 for SIGINT')
  })

  describe('a run that cannot be recorded', () => {
    it.todo('should run the script in the working folder and record nothing when git cannot say the checkout')
    it.todo(
      'should still run the script and give its exit code when the database cannot be written, and say so on stderr'
    )
  })
})
