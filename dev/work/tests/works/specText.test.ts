import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { oneBuildSpecText } from '../../src/works/specText'
import { withAddedSubtask } from '../../src/works/specText'

const spec = `${oneBuildSpecText({ title: 'A work', text: 'Do it.', model: 'opus' })}
It builds it.

## Notes

Kept last.
`

describe(withAddedSubtask.name, () => {
  it('should put the subtask after all that the last one says, numbered next, and in the table of contents', () => {
    const added = withAddedSubtask(spec, 'Check it (review, sonnet)')

    expect(added.subtask).toEqual({ n: 2, title: 'Check it', kind: 'review', model: 'sonnet' })
    expect(added.spec).toContain('It builds it.\n\n### Subtask 2: Check it (review, sonnet)\n\n## Notes')
    const [contents = ''] = added.spec.split('\n# A work\n')
    expect(contents).toContain('[Subtask 2: Check it (review, sonnet)](#subtask-2-check-it-review-sonnet)')
  })

  it('should refuse a line that is no subtask', () => {
    for (const line of ['just words', 'Check it (review)', 'One (build, opus)\nTwo (build, opus)']) {
      expect(() => {
        return withAddedSubtask(spec, line)
      }, line).toThrow(/subtask/)
    }
  })
})
