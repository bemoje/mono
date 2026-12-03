import { describe } from 'vitest'
import { expect } from 'vitest'
import { getLibBundleExternals } from '../getLibBundleExternals'
import { it } from 'vitest'

describe(getLibBundleExternals.name, () => {
  it('should leave out the dependencies, the peer dependencies and those of the root, each once', () => {
    expect(
      getLibBundleExternals(
        {
          dependencies: { '@fix/b': 'workspace:^', 'ext-one': '^1.0.0' },
          devDependencies: { 'tsup': '^8.0.0', 'type-fest': '^6.0.0', '@types/ext-one': '^1.0.0' },
          peerDependencies: { 'eslint': '>=9', 'ext-one': '^1.0.0' },
        },
        { dependencies: { 'root-dep': '^1.0.0' }, devDependencies: { '@types/node': '^24.0.0' } }
      )
    ).toEqual(['root-dep', '@fix/b', 'ext-one', 'eslint'])
  })

  it('should leave out nothing of a lib without dependencies', () => {
    expect(getLibBundleExternals({}, {})).toEqual([])
  })
})
