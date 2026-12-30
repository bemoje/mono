import type { RecordingContext } from '../../src/commands/recordingContext'
import type { RunGit } from '../../src/git/runGit'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { readEvents } from '../../src/database/eventsTable'
import { gatePassedLine } from '../../src/commands/gatePassed'
import { isGatePassedLine } from '../../src/commands/gatePassed'
import { recordGatePassed } from '../../src/commands/gatePassed'
import { useTempRepo } from '../helpers/tempRepo'

describe(recordGatePassed.name, () => {
  const repo = useTempRepo()
  const contextOf = (): RecordingContext => {
    return { mainCheckout: repo.path, events: [], by: 'lead' }
  }
  const gitSaying = (head: string, branch: string): RunGit => {
    return (args) => {
      return args[0] === 'rev-parse' ? `${head}\n` : `${branch}\n`
    }
  }

  it('should record gate-passed of the gate with the sha of HEAD, and the branch unless HEAD is detached', () => {
    const event = recordGatePassed(contextOf(), 'prepush', gitSaying('abc123', 'dev'))
    expect(event).toMatchObject({
      type: 'gate-passed',
      by: 'lead',
      gate: 'prepush',
      head: 'abc123',
      branch: 'dev',
    })
    const detached = recordGatePassed(contextOf(), 'precommit', gitSaying('def456', ''))
    expect(detached).toMatchObject({ gate: 'precommit', head: 'def456' })
    expect(detached).not.toHaveProperty('branch')
    expect(readEvents(repo.path)).toEqual([event, detached])
    expect(gatePassedLine(event)).toBe('gate passed: prepush on abc123')
    expect(isGatePassedLine(gatePassedLine(event))).toBe(true)
  })

  it('should throw for a word that is no gate, and when git cannot say HEAD', () => {
    expect(() => {
      return recordGatePassed(contextOf(), 'ci', gitSaying('abc', 'dev'))
    }).toThrow(/gate/)
    const noHead: RunGit = () => {
      throw new Error('fatal: ambiguous argument HEAD')
    }
    expect(() => {
      return recordGatePassed(contextOf(), 'prepush', noHead)
    }).toThrow('ambiguous argument HEAD')
    expect(readEvents(repo.path)).toEqual([])
  })
})
