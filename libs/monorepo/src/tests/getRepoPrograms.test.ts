import { BuiltInRepoPrograms } from '../BuiltInRepoPrograms'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getRepoPrograms } from '../getRepoPrograms'
import { it } from 'vitest'

describe(getRepoPrograms.name, () => {
  it('should start each program as the repo declares it, and every other one the built-in way', () => {
    expect(getRepoPrograms()).toEqual(BuiltInRepoPrograms)
    expect(getRepoPrograms({ editor: { run: 'program', command: 'idea' }, tsup: undefined })).toEqual({
      ...BuiltInRepoPrograms,
      editor: { run: 'program', command: 'idea' },
    })
  })
})
