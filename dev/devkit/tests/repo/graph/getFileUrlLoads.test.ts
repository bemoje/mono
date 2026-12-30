import { describe } from 'vitest'
import { expect } from 'vitest'
import { getFileUrlLoads } from '../../../src/repo/graph/getFileUrlLoads'
import { it } from 'vitest'
import { vi } from 'vitest'

const { readFileSync } = vi.hoisted(() => {
  return { readFileSync: vi.fn<() => string>() }
})
vi.mock('fs-extra', () => {
  return { default: { readFileSync } }
})

describe(getFileUrlLoads.name, () => {
  const loadsOf = (code: string) => {
    readFileSync.mockReturnValue(code)
    return getFileUrlLoads('/repo/a.ts')
  }

  it('should give the relative paths of new URL calls on import.meta.url, in order', () => {
    expect(
      loadsOf(`
        const a = new Worker(new URL('./internal/worker.ts', import.meta.url), { execArgv: [] })
        const b = new URL("../b.ts", import.meta.url)
        const c = new URL(\`./c.ts\`, import.meta.url)
      `)
    ).toEqual(['./internal/worker.ts', '../b.ts', './c.ts'])
  })

  it('should leave out what is no relative path alone on import.meta.url', () => {
    expect(
      loadsOf(`
        new URL('https://x.dev/a.ts', import.meta.url)
        new URL(\`./\${name}.ts\`, import.meta.url)
        new URL('./a.ts', base)
        new URL('./a.ts')
        new Other('./a.ts', import.meta.url)
        const text = "new URL('./a.ts', import.meta.url)"
      `)
    ).toEqual([])
  })
})
