import { beforeEach } from 'vitest'
import { cruiseModules } from '../../../src/repo/graph/cruiseModules'
import { describe } from 'vitest'
import { expect } from 'vitest'
import extractTSConfig from 'dependency-cruiser/config-utl/extract-ts-config'
import { it } from 'vitest'
import { loadDependencyCruiser } from '../../../src/repo/graph/loadDependencyCruiser'
import { vi } from 'vitest'

vi.mock('dependency-cruiser/config-utl/extract-ts-config', () => {
  return { default: vi.fn() }
})
vi.mock('../../../src/repo/graph/loadDependencyCruiser', () => {
  return { loadDependencyCruiser: vi.fn() }
})

describe(cruiseModules.name, () => {
  const modules = [{ source: 'src/a.ts', dependencies: [{ resolved: 'src/b.ts' }] }]
  const cruise = vi.fn()
  const tsConfig = { options: { strict: true } }

  beforeEach(() => {
    vi.clearAllMocks()
    cruise.mockResolvedValue({ output: { modules } })
    vi.mocked(loadDependencyCruiser).mockResolvedValue({ cruise } as never)
    vi.mocked(extractTSConfig).mockReturnValue(tsConfig as never)
  })

  it('should give the modules that dependency-cruiser finds from the entries, with what each imports', async () => {
    const options = { baseDir: '/repo' }
    expect(await cruiseModules({ entries: ['src/a.ts'], options })).toBe(modules)
    expect(cruise).toHaveBeenCalledWith(['src/a.ts'], options, undefined, undefined)
  })

  it('should read the tsconfig of the path it is given, and none without one', async () => {
    await cruiseModules({ entries: [], options: {} })
    expect(extractTSConfig).not.toHaveBeenCalled()

    await cruiseModules({ entries: [], options: {}, tsConfigPath: 'tsconfig.json' })
    expect(extractTSConfig).toHaveBeenCalledExactlyOnceWith('tsconfig.json')
    expect(cruise).toHaveBeenLastCalledWith([], {}, undefined, { tsConfig })
  })

  it('should throw when dependency-cruiser gives its result as text', async () => {
    cruise.mockResolvedValue({ output: '{"modules":[]}' })
    await expect(cruiseModules({ entries: [], options: {} })).rejects.toThrow(TypeError)
  })
})
