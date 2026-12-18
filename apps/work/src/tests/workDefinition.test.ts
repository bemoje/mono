import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { readDefinition } from '../works/workDefinition'
import { withOwnSubtasks } from '../works/workDefinition'

describe(readDefinition.name, () => {
  it('should read the reviews, and each subtask with its title, model and split reason', () => {
    const plan = [
      '# A work',
      '- Claude review: yes',
      '- Owner review: no',
      '### Task 1: The first (opus)',
      '### Task 2: The second (sonnet, split: model)',
      '### Task 3: The third (haiku, split: scope)',
    ].join('\n')
    expect(readDefinition(plan)).toEqual({
      definition: {
        claudeReview: true,
        ownerReview: false,
        subtasks: [
          { n: 1, title: 'The first', model: 'opus' },
          { n: 2, title: 'The second', model: 'sonnet', split: 'model' },
          { n: 3, title: 'The third', model: 'haiku', split: 'scope' },
        ],
      },
    })
  })

  it('should read a review line that is not there as no, one in any case, and the first of two', () => {
    const subtask = '### Task 1: A (opus)'
    expect(readDefinition(subtask)).toMatchObject({ definition: { claudeReview: false, ownerReview: false } })
    expect(readDefinition(`- CLAUDE review: YES\n- owner REVIEW: Yes\n${subtask}`)).toMatchObject({
      definition: { claudeReview: true, ownerReview: true },
    })
    expect(readDefinition(`- Claude review: no\n- Claude review: yes\n${subtask}`)).toMatchObject({
      definition: { claudeReview: false },
    })
  })

  it("should give a problem for a subtask with no model, the blank plan's (<model>) too, and for a split reason missing after the first subtask, other than model or scope, or on the first", () => {
    expect(readDefinition('### Task 1: A')).toEqual({
      problems: ['subtask 1 has no model: its line ends (<model>)'],
    })
    expect(readDefinition('### Task 1: A (<model>)')).toEqual({
      problems: ['subtask 1 has no model: its line ends (<model>)'],
    })
    expect(readDefinition('### Task 1: A (opus)\n### Task 2: B')).toEqual({
      problems: ['subtask 2 has no model: its line ends (<model>, split: model|scope)'],
    })
    expect(readDefinition('### Task 1: A (opus)\n### Task 2: B (sonnet)')).toEqual({
      problems: ['subtask 2 says no split: "(<model>, split: model)" or "(<model>, split: scope)"'],
    })
    expect(readDefinition('### Task 1: A (opus)\n### Task 2: B (sonnet, split: speed)')).toEqual({
      problems: ['subtask 2\'s split is "speed", not model or scope'],
    })
    expect(readDefinition('### Task 1: A (opus, split: model)')).toEqual({
      problems: ['subtask 1 is no split: "(<model>)"'],
    })
  })

  it('should give every problem at once: a review line neither yes nor no, no subtask line, subtasks not numbered 1 to N in order', () => {
    expect(readDefinition('- Claude review: maybe\n- Owner review: soon')).toEqual({
      problems: [
        '"- Claude review:" says "maybe", not yes or no',
        '"- Owner review:" says "soon", not yes or no',
        'no subtask: "### Task 1: <title> (<model>)"',
      ],
    })
    expect(readDefinition('### Task 1: A (opus)\n### Task 3: B (opus, split: scope)')).toEqual({
      problems: ['the subtasks are numbered 1, 3, not 1 to 2 in order'],
    })
  })

  it('should read no line inside a fenced code block', () => {
    const plan = [
      '```md',
      '- Claude review: yes',
      '### Task 2: B (opus, split: scope)',
      '```',
      '### Task 1: A (opus)',
    ].join('\n')
    expect(readDefinition(plan)).toEqual({
      definition: { claudeReview: false, ownerReview: false, subtasks: [{ n: 1, title: 'A', model: 'opus' }] },
    })
  })
})

describe(withOwnSubtasks.name, () => {
  it("should keep only the work's own subtasks, all with none said, and give a problem when they are none of the plan's", () => {
    const reading = readDefinition('### Task 1: A (opus)\n### Task 2: B (sonnet, split: scope)')
    expect(withOwnSubtasks(reading, [2])).toMatchObject({
      definition: { subtasks: [{ n: 2, title: 'B', model: 'sonnet', split: 'scope' }] },
    })
    expect(withOwnSubtasks(reading, undefined)).toBe(reading)
    expect(withOwnSubtasks(reading, [])).toBe(reading)
    expect(withOwnSubtasks(reading, [5, 6])).toEqual({
      problems: ["its own subtasks, 5, 6, are none of its plan's"],
    })
    const problems = readDefinition('')
    expect(withOwnSubtasks(problems, [1])).toBe(problems)
  })
})
