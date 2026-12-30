import { describe } from 'vitest'
import { expect } from 'vitest'
import { getPackageJsonPublishedFields } from '../../../src/lib/build/getPackageJsonPublishedFields'
import { it } from 'vitest'

const packageJson = {
  name: '@fix/a',
  version: '1.0.0',
  description: 'A.',
  keywords: ['a'],
  type: 'module' as const,
  scripts: { build: 'build it' },
  devkit: { build: { copy: ['schema.json'] } },
  dependencies: { 'ext-one': '^1.0.0' },
  devDependencies: { tsup: '^8.0.0' },
  packageManager: 'yarn@4.0.0',
  publishConfig: { access: 'public' as const },
  preferGlobal: true,
  exports: { '.': './src/index.ts', './fnOne': './src/fnOne.ts' },
}

describe(getPackageJsonPublishedFields.name, () => {
  it('should give the fields that the published package.json of a lib is written from', () => {
    expect(getPackageJsonPublishedFields(packageJson, 'libs')).toEqual({
      name: '@fix/a',
      version: '1.0.0',
      description: 'A.',
      keywords: ['a'],
      dependencies: { 'ext-one': '^1.0.0' },
      exports: { '.': './src/index.ts', './fnOne': './src/fnOne.ts' },
    })
  })

  it("should give an app's package.json without what only the repo needs: devkit's settings too", () => {
    expect(getPackageJsonPublishedFields(packageJson, 'apps')).toEqual({
      name: '@fix/a',
      version: '1.0.0',
      description: 'A.',
      keywords: ['a'],
      type: 'module',
      dependencies: { 'ext-one': '^1.0.0' },
      preferGlobal: true,
      exports: { '.': './src/index.ts', './fnOne': './src/fnOne.ts' },
    })
  })
})
