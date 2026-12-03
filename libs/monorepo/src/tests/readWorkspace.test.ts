import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { it } from 'vitest'
import { readWorkspace } from '../readWorkspace'
import upath from 'upath'

describe(readWorkspace.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>

  beforeAll(() => {
    fixture = createFixtureRepo()
  })
  afterAll(() => fixture.cleanup())

  it('should resolve a relative directory against the repo root', () => {
    const ws = readWorkspace('libs/b', fixture.root)!
    expect(ws.name).toBe('@fix/b')
    expect(ws.path).toBe(upath.join(fixture.root, 'libs/b'))
    expect(ws.relativePath).toBe('libs/b')
    expect(ws.origin).toBe('libs')
    expect(ws.packageJson).toEqual({ name: '@fix/b' })
  })

  it('should accept an absolute directory', () => {
    const ws = readWorkspace(upath.join(fixture.root, 'apps/app'), fixture.root)!
    expect(ws.name).toBe('app')
    expect(ws.relativePath).toBe('apps/app')
    expect(ws.origin).toBe('apps')
  })

  it('should give no workspace, and not throw, for a folder whose package.json has no name', () => {
    fs.outputJsonSync(upath.join(fixture.root, 'libs/nameless/package.json'), {})
    expect(readWorkspace('libs/nameless', fixture.root)).toBeUndefined()
    fs.removeSync(upath.join(fixture.root, 'libs/nameless'))
  })
})
