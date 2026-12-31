import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { questionOptions } from '../../src/events/questionOptions'

describe(questionOptions.name, () => {
  it('should put the recommended option first, which stays the one its pick names', () => {
    const options = ['It is', 'It is not', 'Ask me later']
    const offered = (pick: string, says?: readonly string[]) => {
      return questionOptions({ options, pick, ...(says ? { says } : {}) })
    }

    expect(offered('no', ['yes', 'no', 'later'])).toEqual([
      { say: 'no', means: 'It is not', isPick: true },
      { say: 'yes', means: 'It is', isPick: false },
      { say: 'later', means: 'Ask me later', isPick: false },
    ])
    // With no word of its own an option is typed as it reads, and a reason after a colon is no part of the pick
    expect(offered('ask me later: it is early')[0]).toEqual({
      say: 'Ask me later',
      means: 'Ask me later',
      isPick: true,
    })
    expect(
      offered('none of them').filter(({ isPick }) => {
        return isPick
      })
    ).toEqual([])
  })
})
