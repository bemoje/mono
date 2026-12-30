import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { parseYarnLockfilePeers } from '../../../src/repo/packages/parseYarnLockfilePeers'

const LOCKFILE = `
__metadata:
  version: 8
  cacheKey: 10c0

"@bemoje/eslint@workspace:^, @bemoje/eslint@workspace:libs/eslint":
  version: 0.0.0-use.local
  resolution: "@bemoje/eslint@workspace:libs/eslint"
  peerDependencies:
    typescript: ">=4.8.4 <6.1.0"
  languageName: unknown
  linkType: soft

"typescript-eslint@npm:^8.74.0":
  version: 8.74.0
  resolution: "typescript-eslint@npm:8.74.0"
  dependencies:
    "@typescript-eslint/parser": "npm:8.74.0"
  peerDependencies:
    eslint: ^8.57.0 || ^9.0.0
    typescript: ">=4.8.4 <6.1.0"
  languageName: node
  linkType: hard

"@eslint/js@npm:^10.0.1":
  version: 10.0.1
  resolution: "@eslint/js@npm:10.0.1"
  peerDependencies:
    eslint: ^10.0.0
  peerDependenciesMeta:
    eslint:
      optional: true
  languageName: node
  linkType: hard

"@eslint/js@npm:^9.0.0":
  version: 9.0.0
  resolution: "@eslint/js@npm:9.0.0"
  peerDependencies:
    eslint: ^10.0.0
  languageName: node
  linkType: hard

"tar@npm:^8.0.2":
  version: 8.0.2
  resolution: "tar@npm:8.0.2"
  languageName: node
  linkType: hard
`

describe(parseYarnLockfilePeers.name, () => {
  it('should give the peers of each installed package, optional ones too, once, and not those of a workspace', () => {
    expect(parseYarnLockfilePeers(LOCKFILE)).toEqual([
      { package: 'typescript-eslint', peer: 'eslint', range: '^8.57.0 || ^9.0.0' },
      { package: 'typescript-eslint', peer: 'typescript', range: '>=4.8.4 <6.1.0' },
      { package: '@eslint/js', peer: 'eslint', range: '^10.0.0' },
    ])
  })
})
