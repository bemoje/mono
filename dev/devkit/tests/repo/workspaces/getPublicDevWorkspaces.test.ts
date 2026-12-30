import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { getPublicDevWorkspaces } from '../../../src/repo/workspaces/getPublicDevWorkspaces'
import { getWorkspaces } from '../../../src/repo/workspaces/getWorkspaces'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../../src/repo/workspaces/getWorkspaces')

const publicDev = createTestWorkspace('devkit', 'dev/devkit')
const falseDev = createTestWorkspace('work', 'dev/work', { private: false })
const privateDev = createTestWorkspace('play', 'dev/play', { private: true })
const lib = createTestWorkspace('@fix/a', 'libs/a')
const privateLib = createTestWorkspace('@fix/b', 'libs/b', { private: true })
const app = createTestWorkspace('app', 'apps/app')

describe(getPublicDevWorkspaces.name, () => {
  it('should give each workspace of dev/ whose package.json does not say "private": true', () => {
    vi.mocked(getWorkspaces).mockReturnValue([publicDev, falseDev, privateDev])
    expect(getPublicDevWorkspaces()).toEqual([publicDev, falseDev])
  })

  it('should leave out a private workspace of dev/, and a lib or an app that is private or not', () => {
    vi.mocked(getWorkspaces).mockReturnValue([privateDev, lib, privateLib, app])
    expect(getPublicDevWorkspaces()).toEqual([])
  })
})
