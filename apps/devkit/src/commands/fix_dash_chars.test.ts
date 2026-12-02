import type { Logger } from '@bemoje/node/createLogger'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { fixDashCharsAction } from './fix_dash_chars'
import fs from 'fs-extra'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'
import { vi } from 'vitest'

describe(fixDashCharsAction.name, () => {
  it('should replace the em dashes in the files, but not in what is built or installed', async () => {
    const dir = fs.mkdtempSync(upath.join(os.tmpdir(), 'fix-dash-chars-'))
    const dash = String.fromCharCode(8212)
    const files = [
      'src/a.ts',
      'libs/x/dist/lib/index.cjs.map',
      '.dist/libs/x/lib/index.cjs.map',
      '.dist/coverage/index.html',
      'node_modules/pkg/index.js',
      'libs/x/node_modules/y.js',
    ]
    try {
      for (const file of files) {
        fs.outputFileSync(upath.join(dir, file), `a ${dash} b`)
      }
      await fixDashCharsAction({}, { logger: { info: vi.fn() } as unknown as Logger }, dir)
      expect(fs.readFileSync(upath.join(dir, 'src/a.ts'), 'utf8')).toBe('a - b')
      for (const file of files.slice(1)) {
        expect(fs.readFileSync(upath.join(dir, file), 'utf8')).toBe(`a ${dash} b`)
      }
    } finally {
      fs.removeSync(dir)
    }
  })
})
