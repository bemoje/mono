import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { readDefinition } from '../pieces/pieceDefinition'
import { withOwnTasks } from '../pieces/pieceDefinition'

describe(readDefinition.name, () => {
  it('should read the reviews, and each task with its title, model and split reason', () => {
    const plan = [
      '# A piece',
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
        tasks: [
          { n: 1, title: 'The first', model: 'opus' },
          { n: 2, title: 'The second', model: 'sonnet', split: 'model' },
          { n: 3, title: 'The third', model: 'haiku', split: 'scope' },
        ],
      },
    })
  })

  it('should read a review line that is not there as no, one in any case, and the first of two', () => {
    const task = '### Task 1: A (opus)'
    expect(readDefinition(task)).toMatchObject({ definition: { claudeReview: false, ownerReview: false } })
    expect(readDefinition(`- CLAUDE review: YES\n- owner REVIEW: Yes\n${task}`)).toMatchObject({
      definition: { claudeReview: true, ownerReview: true },
    })
    expect(readDefinition(`- Claude review: no\n- Claude review: yes\n${task}`)).toMatchObject({
      definition: { claudeReview: false },
    })
  })

  it("should give a problem for a task with no model, the blank plan's (<model>) too, and for a split reason missing after the first task, other than model or scope, or on the first", () => {
    expect(readDefinition('### Task 1: A')).toEqual({
      problems: ['task 1 has no model: its line ends (<model>)'],
    })
    expect(readDefinition('### Task 1: A (<model>)')).toEqual({
      problems: ['task 1 has no model: its line ends (<model>)'],
    })
    expect(readDefinition('### Task 1: A (opus)\n### Task 2: B')).toEqual({
      problems: ['task 2 has no model: its line ends (<model>, split: model|scope)'],
    })
    expect(readDefinition('### Task 1: A (opus)\n### Task 2: B (sonnet)')).toEqual({
      problems: ['task 2 says no split: "(<model>, split: model)" or "(<model>, split: scope)"'],
    })
    expect(readDefinition('### Task 1: A (opus)\n### Task 2: B (sonnet, split: speed)')).toEqual({
      problems: ['task 2\'s split is "speed", not model or scope'],
    })
    expect(readDefinition('### Task 1: A (opus, split: model)')).toEqual({
      problems: ['task 1 is no split: "(<model>)"'],
    })
  })

  it('should give every problem at once: a review line neither yes nor no, no task line, tasks not numbered 1 to N in order', () => {
    expect(readDefinition('- Claude review: maybe\n- Owner review: soon')).toEqual({
      problems: [
        '"- Claude review:" says "maybe", not yes or no',
        '"- Owner review:" says "soon", not yes or no',
        'no task: "### Task 1: <title> (<model>)"',
      ],
    })
    expect(readDefinition('### Task 1: A (opus)\n### Task 3: B (opus, split: scope)')).toEqual({
      problems: ['the tasks are numbered 1, 3, not 1 to 2 in order'],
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
      definition: { claudeReview: false, ownerReview: false, tasks: [{ n: 1, title: 'A', model: 'opus' }] },
    })
  })
})

describe(withOwnTasks.name, () => {
  it("should keep only the piece's own tasks, all with none said, and give a problem when they are none of the plan's", () => {
    const reading = readDefinition('### Task 1: A (opus)\n### Task 2: B (sonnet, split: scope)')
    expect(withOwnTasks(reading, [2])).toMatchObject({
      definition: { tasks: [{ n: 2, title: 'B', model: 'sonnet', split: 'scope' }] },
    })
    expect(withOwnTasks(reading, undefined)).toBe(reading)
    expect(withOwnTasks(reading, [])).toBe(reading)
    expect(withOwnTasks(reading, [5, 6])).toEqual({ problems: ["its own tasks, 5, 6, are none of its plan's"] })
    const problems = readDefinition('')
    expect(withOwnTasks(problems, [1])).toBe(problems)
  })
})
