import { describe } from 'vitest'
import { expect } from 'vitest'
import { getTestsDependentOnFiles } from '../../../src/lib/test/getTestsDependentOnFiles'
import { it } from 'vitest'

describe(getTestsDependentOnFiles.name, () => {
  const imports = new Map([
    ['src/a.ts', ['src/b.ts']],
    ['src/b.ts', ['src/c.ts']],
    ['src/c.ts', []],
    ['src/d.ts', []],
    ['src/a.test.ts', ['src/a.ts']],
    ['src/c.test.ts', ['src/c.ts']],
    ['src/lonely.test.ts', []],
    ['src/d.spec.ts', ['src/d.ts']],
  ])

  it('should select a changed test that nothing imports', () => {
    expect(getTestsDependentOnFiles(['src/lonely.test.ts'], imports)).toEqual(['src/lonely.test.ts'])
    expect(getTestsDependentOnFiles(['src/new.test.ts'], imports)).toEqual(['src/new.test.ts'])
  })

  it('should select every test that depends on a changed file, directly or through other files', () => {
    expect(getTestsDependentOnFiles(['src/c.ts'], imports)).toEqual(['src/a.test.ts', 'src/c.test.ts'])
    expect(getTestsDependentOnFiles(['src/b.ts'], imports)).toEqual(['src/a.test.ts'])
    expect(getTestsDependentOnFiles(['src/d.ts'], imports)).toEqual(['src/d.spec.ts'])
  })

  it('should select no test for a file that no test depends on, or for no file', () => {
    expect(getTestsDependentOnFiles(['README.md', 'src/unknown.ts'], imports)).toEqual([])
    expect(getTestsDependentOnFiles([], imports)).toEqual([])
  })

  it('should give each test once, sorted', () => {
    expect(getTestsDependentOnFiles(['src/c.ts', 'src/a.ts', 'src/c.test.ts', 'src/a.test.ts'], imports)).toEqual([
      'src/a.test.ts',
      'src/c.test.ts',
    ])
  })

  it('should select every test for a file that each test imports, as a config file is', () => {
    const withConfig = new Map<string, readonly string[]>(
      [...imports].map(([file, deps]) => {
        return [file, [...deps, 'vitest.config.ts']] as [string, string[]]
      })
    )
    withConfig.set('vitest.config.ts', [])
    expect(getTestsDependentOnFiles(['vitest.config.ts'], withConfig)).toEqual([
      'src/a.test.ts',
      'src/c.test.ts',
      'src/d.spec.ts',
      'src/lonely.test.ts',
    ])
  })
})
