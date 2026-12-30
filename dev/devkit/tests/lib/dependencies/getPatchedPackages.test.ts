import { describe } from 'vitest'
import { expect } from 'vitest'
import { getPatchedPackages } from '../../../src/lib/dependencies/getPatchedPackages'
import { it } from 'vitest'

describe(getPatchedPackages.name, () => {
  it('should give each package a patch pins, by name, with its patch file', () => {
    expect(
      getPatchedPackages({
        'tsup@npm:^9.0.0': 'patch:tsup@npm%3A9.0.0#~/.yarn/patches/tsup.patch',
        '@scope/pkg': 'patch:@scope/pkg@npm%3A1.0.0#./patches/pkg.patch::locator=x',
        'typescript@npm:^6.0.0': 'patch:typescript@npm%3A6.0.3#~/.yarn/patches/ts.patch',
      })
    ).toEqual({
      'tsup': '.yarn/patches/tsup.patch',
      '@scope/pkg': './patches/pkg.patch::locator=x',
      'typescript': '.yarn/patches/ts.patch',
    })
  })

  it('should leave out what is no patch, a package nested under another, and no resolutions', () => {
    expect(getPatchedPackages({ 'tar': '^8.0.2', 'a/b': 'patch:b@npm%3A1.0.0#~/.yarn/patches/b.patch' })).toEqual(
      {}
    )
    expect(getPatchedPackages()).toEqual({})
  })
})
