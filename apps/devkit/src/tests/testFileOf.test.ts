import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { testFileOf } from '../lib/testFileOf'

describe(testFileOf.name, () => {
  it('should put the test prefix before the extension, the folder kept', () => {
    expect(testFileOf('index.ts')).toBe('index.test.ts')
    expect(testFileOf('libs/a/src/main.mts')).toBe('libs/a/src/main.test.mts')
  })
})
