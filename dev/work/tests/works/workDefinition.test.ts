import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { readDefinition } from '../../src/works/workDefinition'

const specOf = (...kinds: string[]) => {
  return kinds
    .map((kind, i) => {
      return `### Subtask ${i + 1}: S${i + 1} (${kind})`
    })
    .join('\n')
}

describe(readDefinition.name, () => {
  it("should read each subtask's kind, model and gate", () => {
    const reading = readDefinition(
      specOf(
        'build, opus',
        'review, sonnet',
        'owner-review',
        'tests, sonnet',
        'gate: yarn prepush',
        'browser-check, haiku'
      )
    )
    expect(reading).toEqual({
      definition: {
        subtasks: [
          { n: 1, title: 'S1', kind: 'build', model: 'opus' },
          { n: 2, title: 'S2', kind: 'review', model: 'sonnet' },
          { n: 3, title: 'S3', kind: 'owner-review' },
          { n: 4, title: 'S4', kind: 'tests', model: 'sonnet' },
          { n: 5, title: 'S5', kind: 'gate', gate: 'prepush' },
          { n: 6, title: 'S6', kind: 'browser-check', model: 'haiku' },
        ],
      },
    })
  })

  it('should read a definition with no tests, with or without an owner review', () => {
    const withoutTests = readDefinition(specOf('build, opus', 'review, sonnet', 'gate: yarn prepush'))
    expect(withoutTests).toEqual({
      definition: {
        subtasks: [
          { n: 1, title: 'S1', kind: 'build', model: 'opus' },
          { n: 2, title: 'S2', kind: 'review', model: 'sonnet' },
          { n: 3, title: 'S3', kind: 'gate', gate: 'prepush' },
        ],
      },
    })
    expect(
      readDefinition(specOf('build, opus', 'review, sonnet', 'owner-review', 'gate: yarn prepush'))
    ).toHaveProperty('definition')
  })

  it('should refuse a definition out of the order build, review, owner-review, tests, gate, browser-check', () => {
    const reading = readDefinition(specOf('build, opus', 'tests, sonnet', 'review, opus', 'gate: yarn prepush'))
    expect(reading).toMatchObject({
      problems: [expect.stringContaining('the subtasks are build, tests, review, gate: yarn prepush')],
    })
  })

  it('should name the tests as optional in a refusal, and refuse tests twice or after the gate', () => {
    const reading = readDefinition(specOf('build, opus', 'gate: yarn prepush'))
    expect(reading).toMatchObject({ problems: [expect.stringContaining('[owner-review], [tests], gate')] })
    expect(
      readDefinition(specOf('build, opus', 'review, opus', 'tests, sonnet', 'tests, sonnet', 'gate: yarn prepush'))
    ).toHaveProperty('problems')
    expect(
      readDefinition(specOf('build, opus', 'review, opus', 'gate: yarn prepush', 'tests, sonnet'))
    ).toHaveProperty('problems')
  })
})
