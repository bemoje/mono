import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getTsconfigPaths } from './getTsconfigPaths'
import { it } from 'vitest'
import pathe from 'pathe'

describe(getTsconfigPaths.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>

  beforeAll(() => {
    fixture = createFixtureRepo()
  })
  afterAll(() => fixture.cleanup())

  it('should read the paths of tsconfig.paths.json in the repo root', () => {
    expect(getTsconfigPaths(fixture.root)).toEqual({
      '@fix/a': ['./libs/a/src/index.ts'],
      '@fix/b': ['./libs/b/src/index.ts'],
    })
  })

  it('should return an empty object if the file does not exist', () => {
    expect(getTsconfigPaths(pathe.join(fixture.root, 'libs/a'))).toEqual({})
  })

  it('should return an empty object if the file has no paths', () => {
    const dirpath = pathe.join(fixture.root, 'libs/b')
    fs.outputJsonSync(pathe.join(dirpath, 'tsconfig.paths.json'), { compilerOptions: {} })
    expect(getTsconfigPaths(dirpath)).toEqual({})
    fs.outputJsonSync(pathe.join(dirpath, 'tsconfig.paths.json'), {})
    expect(getTsconfigPaths(dirpath)).toEqual({})
  })

  it('should default to the repo that contains the current working directory', () => {
    expect(getTsconfigPaths()).toHaveProperty('@bemoje/monorepo')
  })
})
