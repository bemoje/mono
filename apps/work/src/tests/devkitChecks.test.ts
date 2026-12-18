import type { ICommand } from '@bemoje/cli/ICommand'
import { DEVKIT_CHECKS } from '../hooks/shellCommand'
import { checkRunAlone } from '../hooks/shellCommand'
import { cli } from '../../../devkit/src/cli'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

/** What the hook lets through of `yarn dk vitest`: it is the gates' own way to run the tests, and `open-coverage` only opens a report. */
const LET_THROUGH_OF_VITEST = ['run', 'precommit', 'prepush', 'open-coverage']

const GATE_COMMANDS = Object.values(cli.commands).filter((command) => {
  return command.group === 'Gate'
})
const VITEST = GATE_COMMANDS.filter((command) => {
  return command.name === 'vitest'
})
const CHECKS = GATE_COMMANDS.filter((command) => {
  return !VITEST.includes(command)
})

function wordsOf(command: ICommand): string[] {
  return [command.name, ...command.aliases]
}

describe('the check commands of the hook and the cli of devkit', () => {
  it('should refuse each Gate command of devkit by its name and by each alias, naming it by its name', () => {
    expect(CHECKS.length).toBeGreaterThan(0)
    for (const command of CHECKS) {
      for (const word of wordsOf(command)) {
        expect(checkRunAlone(`yarn dk ${word}`), word).toBe(`yarn dk ${command.name}`)
      }
    }
  })

  it('should refuse each subcommand of vitest but the ones the gates run, by each name and alias of both', () => {
    const [vitest] = VITEST
    expect(vitest).toBeDefined()
    const subcommands = Object.values(vitest?.commands ?? {})
    const refused = subcommands.filter((sub) => {
      return !LET_THROUGH_OF_VITEST.includes(sub.name)
    })
    expect(refused.length).toBeGreaterThan(0)
    for (const word of wordsOf(vitest as ICommand)) {
      expect(checkRunAlone(`yarn dk ${word}`), word).toBeUndefined()
      for (const sub of subcommands) {
        for (const subWord of wordsOf(sub)) {
          const command = `yarn dk ${word} ${subWord}`
          const isRefused = refused.includes(sub)
          expect(checkRunAlone(command), command).toBe(isRefused ? `yarn dk vitest ${sub.name}` : undefined)
        }
      }
    }
  })

  it('should refuse a check in each name and alias of dk run, which runs the commands that are its words', () => {
    const run = cli.commands.run
    expect(run).toBeDefined()
    for (const word of wordsOf(run)) {
      expect(checkRunAlone(`yarn dk ${word} eslint`), word).toBe('yarn dk eslint')
    }
  })

  it('should list in the hook only the names and aliases of a Gate command of devkit, each with its name', () => {
    expect(DEVKIT_CHECKS.size).toBeGreaterThan(0)
    for (const [word, name] of DEVKIT_CHECKS) {
      const command = CHECKS.find((check) => {
        return wordsOf(check).includes(word)
      })
      expect(command?.name, word).toBe(name)
    }
  })
})
