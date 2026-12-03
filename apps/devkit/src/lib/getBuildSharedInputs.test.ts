// The files that the build commands load, which it follows from their source
// @reads apps/devkit/src/**/*.ts libs/*/src/**/*.ts **/package.json

import { ROOT_BUILD_CONFIGS } from './getBuildSharedInputs'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getBuildCommandFiles } from './getBuildSharedInputs'
import { getBuildSharedInputs } from './getBuildSharedInputs'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'

describe(getBuildSharedInputs.name, () => {
  const root = getRepoRootDirpath()

  it('should name the base that every lib builds with (tsup.config.base.mjs) among the root configs', () => {
    expect(ROOT_BUILD_CONFIGS).toEqual(['tsconfig.json', 'tsconfig.paths.json', 'tsup.config.base.mjs'])
  })

  it('should hold the files of the build commands, the root configs and what decides the installed versions', () => {
    const inputs = getBuildSharedInputs(root)
    expect(inputs).toEqual([
      ...getBuildCommandFiles(root),
      ...ROOT_BUILD_CONFIGS,
      'package.json',
      'yarn.lock',
      '.yarnrc.yml',
    ])
    expect(inputs).toContain('apps/devkit/src/commands/build_lib.ts')
  })
})
