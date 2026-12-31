import type { BuildOptions } from 'esbuild'
import { createBundleGuardPlugin } from '../../../src/lib/build/createBundleGuardPlugin'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { findStrayImports } from '../../../src/lib/build/findStrayImports'
import { it } from 'vitest'
import { vi } from 'vitest'

vi.mock('../../../src/lib/build/findStrayImports')

const WORKSPACES = [{ name: 'a', dirpath: '/repo/apps/a' }] as const

describe(createBundleGuardPlugin.name, () => {
  const initialOptions: BuildOptions = { absWorkingDir: '/repo' }
  const onEnd = vi.fn()
  void createBundleGuardPlugin(WORKSPACES).setup({ initialOptions, onEnd } as never)
  const end = onEnd.mock.calls[0]![0] as (result: object) => unknown

  it('should have esbuild list what it bundles, and fail the build for each stray import', () => {
    const inputs = {}
    vi.mocked(findStrayImports).mockReturnValueOnce(['one', 'two'])
    expect(initialOptions.metafile).toBe(true)
    expect(end({ metafile: { inputs } })).toEqual({ errors: [{ text: 'one' }, { text: 'two' }] })
    expect(findStrayImports).toHaveBeenCalledWith(inputs, { cwd: '/repo', workspaces: WORKSPACES })
  })

  it('should add nothing to a build that failed before it', () => {
    expect(end({})).toEqual({ errors: [] })
  })
})
