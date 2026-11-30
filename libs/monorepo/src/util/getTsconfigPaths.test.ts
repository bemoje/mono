import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getTsconfigPaths } from './getTsconfigPaths'
import { it } from 'vitest'
import upath from 'upath'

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
    expect(getTsconfigPaths(upath.join(fixture.root, 'libs/a'))).toEqual({})
  })

  it('should default to the repo that contains the current working directory', () => {
    expect(getTsconfigPaths()).toHaveProperty('@mono/monorepo')
  })
})
