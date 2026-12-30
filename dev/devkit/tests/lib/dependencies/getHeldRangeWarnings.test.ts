import type { DependencyRange } from '../../../src/lib/dependencies/DependencyRange'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getHeldRangeWarnings } from '../../../src/lib/dependencies/getHeldRangeWarnings'
import { it } from 'vitest'

const holds = { '@types/node': { below: '25', why: 'the repo runs Node 24' } }
const range = (workspace: string, name: string, range: string): DependencyRange => {
  return { workspace, field: 'devDependencies', name, range }
}

describe(getHeldRangeWarnings.name, () => {
  it('should warn for each range that starts at or past the bound, naming the hold and its reason', () => {
    expect(
      getHeldRangeWarnings(
        [range('a', '@types/node', '^25.0.0'), range('b', '@types/node', '>=26'), range('c', '@types/node', '25')],
        holds
      )
    ).toEqual([
      'a: @types/node ^25.0.0 is at or past the hold below 25: the repo runs Node 24',
      'b: @types/node >=26 is at or past the hold below 25: the repo runs Node 24',
      'c: @types/node 25 is at or past the hold below 25: the repo runs Node 24',
    ])
  })

  it('should not warn for a range that starts below the bound, a package not held, or a range that is no semver range', () => {
    expect(
      getHeldRangeWarnings(
        [
          range('a', '@types/node', '^24.19.4'),
          range('b', '@types/node', '>=13.7.0'),
          range('c', 'other', '^30.0.0'),
          range('d', '@types/node', 'workspace:^'),
          range('e', '@types/node', 'https://example.test/x.tgz'),
        ],
        holds
      )
    ).toEqual([])
  })

  it('should hold no package that is only a property of every object', () => {
    expect(getHeldRangeWarnings([range('a', 'constructor', '^1.0.0')], holds)).toEqual([])
  })

  it('should read the holds of repo.config.ts by default', () => {
    expect(getHeldRangeWarnings([range('a', '@types/node', '^26.0.0')])[0]).toContain('hold below 25')
  })
})
