import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { getUntestedTypes } from '../../../src/lib/cleanup/getUntestedTypes'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('fs-extra', () => {
  return {
    default: {
      existsSync: vi.fn(() => {
        return true
      }),
      readdirSync: vi.fn(),
    },
  }
})

function untestedOf(directories: { types: string[]; tests: string[] }) {
  vi.mocked(fs.readdirSync).mockImplementation(((dirpath: string) => {
    return dirpath === '/repo/libs/types/src/types' ? directories.types : directories.tests
  }) as never)
  return getUntestedTypes(createTestWorkspace('@fix/types', 'libs/types'))
}

describe(getUntestedTypes.name, () => {
  it('should give each type without a test of its name, and the test it lacks', () => {
    const untested = untestedOf({ types: ['Foo.ts', 'Bar.ts', 'Baz.ts'], tests: ['Bar.test.ts', 'index.test.ts'] })
    expect(untested).toEqual([
      { file: 'libs/types/src/types/Baz.ts', test: 'libs/types/tests/types/Baz.test.ts' },
      { file: 'libs/types/src/types/Foo.ts', test: 'libs/types/tests/types/Foo.test.ts' },
    ])
    expectTypeOf(untested).toEqualTypeOf<{ file: string; test: string }[]>()
  })

  it('should give none when each has its test', () => {
    expect(untestedOf({ types: ['Foo.ts'], tests: ['Foo.test.ts'] })).toEqual([])
  })

  it('should not take a test of another case or of a longer name for it', () => {
    expect(untestedOf({ types: ['Foo.ts'], tests: ['foo.test.ts', 'FooBar.test.ts', 'Foo.ts'] })).toHaveLength(1)
  })

  it('should ask no test of a file that is not published', () => {
    expect(untestedOf({ types: ['Foo.temp.ts', 'README.md'], tests: [] })).toEqual([])
  })
})
