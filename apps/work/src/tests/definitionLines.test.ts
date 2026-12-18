import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { definitionLines } from '../works/definitionLines'

describe(definitionLines.name, () => {
  it('reads the subtask lines, with Windows line endings, and nothing inside a fenced code block', () => {
    const text = '### Subtask 1: First (build, opus)\r\n- a line\r\n### Subtask 2: Second  \r\n'
    expect(definitionLines(text)).toEqual([
      { n: 1, rest: 'First (build, opus)' },
      { n: 2, rest: 'Second' },
    ])
    expect(
      definitionLines('### Subtask 1: A\n```md\n### Subtask 2: no\n```\n~~~~\n### Subtask 3: no\n~~~\n~~~~\n')
    ).toHaveLength(1)
    expect(definitionLines('### Task 1: an old line (opus)')).toEqual([])
  })
})
