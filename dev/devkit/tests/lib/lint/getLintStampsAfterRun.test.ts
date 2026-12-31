import type { LintStamps } from '../../../src/lib/lint/LintStamps'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getLintStampsAfterRun } from '../../../src/lib/lint/getLintStampsAfterRun'
import { it } from 'vitest'

// b.ts imports a.ts; c.ts imports nothing; config.ts is global.
const AFTER: Readonly<LintStamps> = {
  global: ['config.ts'],
  files: new Map([
    ['a.ts', { stamp: 'a2', dependencies: ['a.ts', 'config.ts'] }],
    ['b.ts', { stamp: 'b2', dependencies: ['a.ts', 'b.ts', 'config.ts'] }],
    ['c.ts', { stamp: 'c2', dependencies: ['c.ts', 'config.ts'] }],
    ['config.ts', { stamp: 'config2', dependencies: ['config.ts'] }],
  ]),
}

const STORED = { 'a.ts': 'a1', 'b.ts': 'b1', 'c.ts': 'c1', 'config.ts': 'config1' } as const

describe(getLintStampsAfterRun.name, () => {
  it('should keep the stored stamp of a file not linted, and stamp a file linted that came out clean', () => {
    expect(getLintStampsAfterRun(AFTER, STORED, { linted: ['c.ts'], clean: ['c.ts'], fixed: [] })).toEqual({
      ...STORED,
      'c.ts': 'c2',
    })
  })

  it('should stamp no file that came out with a message, also when the run failed, and stamp those clean', () => {
    const run = { linted: ['a.ts', 'b.ts', 'c.ts'], clean: ['c.ts'], fixed: [] }
    expect(getLintStampsAfterRun(AFTER, STORED, run)).toEqual({ 'c.ts': 'c2', 'config.ts': 'config1' })
  })

  it('should stamp a file that a fix changed with its stamp after the fix', () => {
    const run = { linted: ['a.ts'], clean: ['a.ts'], fixed: ['a.ts'] }
    expect(getLintStampsAfterRun(AFTER, STORED, run)['a.ts']).toBe('a2')
  })

  it('should not stamp a file whose dependency a fix changed: it was linted against what is no longer there', () => {
    const run = { linted: ['a.ts', 'b.ts'], clean: ['a.ts', 'b.ts'], fixed: ['a.ts'] }
    expect(getLintStampsAfterRun(AFTER, STORED, run)).toEqual({
      'a.ts': 'a2',
      'c.ts': 'c1',
      'config.ts': 'config1',
    })
  })

  it('should stamp no file linted when a fix changed a global file, the global file itself included', () => {
    const run = { linted: ['c.ts', 'config.ts'], clean: ['c.ts', 'config.ts'], fixed: ['config.ts'] }
    expect(getLintStampsAfterRun(AFTER, STORED, run)).toEqual({ 'a.ts': 'a1', 'b.ts': 'b1' })
  })

  it('should leave out a file that is not there any more', () => {
    const after = {
      ...AFTER,
      files: new Map(
        [...AFTER.files].filter(([file]) => {
          return file !== 'c.ts'
        })
      ),
    }
    expect(getLintStampsAfterRun(after, STORED, { linted: [], clean: [], fixed: [] })).not.toHaveProperty('c.ts')
  })
})
