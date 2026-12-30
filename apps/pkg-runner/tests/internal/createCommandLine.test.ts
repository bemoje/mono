import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import assert from 'node:assert'
import { createCommandLine } from '../../src/internal/createCommandLine'

describe(createCommandLine.name, () => {
  const scriptArgs = ['--watch', '', ' a b ']

  function argsFor(packageManager: Parameters<typeof createCommandLine>[0], args: string[]) {
    return createCommandLine(packageManager, 'dev', args).args
  }

  it('examples', () => {
    expect(() => {
      assert.deepStrictEqual(createCommandLine('npm', 'dev', ['--watch']), {
        program: 'npm',
        args: ['run', 'dev', '--', '--watch'],
      })
    }).not.toThrow()
  })

  it('should add no -- without arguments', () => {
    for (const packageManager of ['npm', 'pnpm', 'yarn', 'yarn-classic'] as const) {
      expect(argsFor(packageManager, [])).toEqual(['run', 'dev'])
    }
  })

  it('should give npm every argument after a --, also a -- of the caller', () => {
    expect(argsFor('npm', scriptArgs)).toEqual(['run', 'dev', '--', ...scriptArgs])
    expect(argsFor('npm', ['--', 'x'])).toEqual(['run', 'dev', '--', '--', 'x'])
  })

  it.each(['pnpm', 'yarn'] as const)('should add no -- for %s, which would pass it on', (packageManager) => {
    expect(createCommandLine(packageManager, 'dev', scriptArgs).program).toBe(packageManager)
    expect(argsFor(packageManager, scriptArgs)).toEqual(['run', 'dev', ...scriptArgs])
    expect(argsFor(packageManager, ['a', '--', 'b'])).toEqual(['run', 'dev', 'a', '--', 'b'])
  })

  it('should add a -- for yarn classic only where the arguments have one', () => {
    expect(createCommandLine('yarn-classic', 'dev', []).program).toBe('yarn')
    expect(argsFor('yarn-classic', scriptArgs)).toEqual(['run', 'dev', ...scriptArgs])
    expect(argsFor('yarn-classic', ['a', '--', 'b'])).toEqual(['run', 'dev', '--', 'a', '--', 'b'])
  })
})
