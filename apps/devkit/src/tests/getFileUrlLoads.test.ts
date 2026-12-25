import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getFileUrlLoads } from '../repo/graph/getFileUrlLoads'
import { it } from 'vitest'
import os from 'node:os'
import path from 'node:path'

describe(getFileUrlLoads.name, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'url-loads-'))
  afterAll(() => {
    fs.removeSync(dir)
  })
  const loadsOf = (code: string) => {
    const file = path.join(dir, 'a.ts')
    fs.writeFileSync(file, code)
    return getFileUrlLoads(file)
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
