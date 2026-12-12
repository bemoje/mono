// The imports of a file of devkit into the libs, by the exports of their package.json
// @reads **/package.json

import { afterEach } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { it } from 'vitest'
import os from 'node:os'
import { pathToFileURL } from 'node:url'
import upath from 'upath'
import { withTaskCode } from '../lib/withTaskCode'

describe(withTaskCode.name, () => {
  const argv1 = process.argv[1]
  const dirs: string[] = []
  afterEach(() => {
    process.argv[1] = argv1
    dirs.splice(0).forEach((dir) => {
      return fs.removeSync(dir)
    })
  })
  const tempDir = () => {
    const dir = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'with-task-code-')))
    dirs.push(dir)
    return dir
  }

  it('should give the globs, then the task file and the files of the repo it imports, however deep, run from source', () => {
    const root = tempDir()
    fs.outputJsonSync(upath.join(root, 'package.json'), { name: 'repo', workspaces: [] })
    fs.outputFileSync(
      upath.join(root, 'tasks/one.ts'),
      "import { a } from '../lib/a'\nimport type { T } from './t'\n"
    )
    fs.outputFileSync(upath.join(root, 'lib/a.ts'), "export { b as a } from './b'\n")
    fs.outputFileSync(upath.join(root, 'lib/b.ts'), "export const b = () => import('./lazy')\n")
    fs.outputFileSync(upath.join(root, 'lib/lazy.ts'), 'export {}\n')
    fs.outputFileSync(upath.join(root, 'tasks/t.ts'), 'export type T = 1\n')
    const configFiles = withTaskCode(pathToFileURL(upath.join(root, 'tasks/one.ts')).href, ['tsconfig.json'])
    expect(configFiles({ root })).toEqual(['tsconfig.json', 'lib/a.ts', 'lib/b.ts', 'lib/lazy.ts', 'tasks/one.ts'])
  })

  it('should find the code of a task of this repo, and what it imports from the libs', () => {
    const root = getRepoRootDirpath()
    const url = pathToFileURL(upath.join(root, 'apps/devkit/src/lib/withTaskCode.ts')).href
    const files = withTaskCode(url, [])({ root })
    expect(files).toContain('apps/devkit/src/lib/withTaskCode.ts')
    expect(files).toContain('libs/monorepo/src/getLocalImportClosure.ts')
  })

  it('should give the files of the bundle, run as the built bundle (no module url)', () => {
    const dist = tempDir()
    for (const file of ['devkit.cjs', 'devkit.mjs', 'devkit.cjs.map', 'package.json', 'README.md']) {
      fs.outputFileSync(upath.join(dist, file), '')
    }
    process.argv[1] = upath.join(dist, 'devkit.mjs')
    const files = withTaskCode(undefined, ['yarn.lock'])({ root: tempDir() })
    expect(files).toEqual(['yarn.lock', upath.join(dist, 'devkit.cjs'), upath.join(dist, 'devkit.mjs')])
  })

  it('should take the other config files from a function of the root', () => {
    const root = tempDir()
    fs.outputJsonSync(upath.join(root, 'package.json'), { name: 'repo', workspaces: [] })
    fs.outputFileSync(upath.join(root, 'task.ts'), '')
    const configFiles = withTaskCode(pathToFileURL(upath.join(root, 'task.ts')).href, (from) => {
      return [`${from}/a.json`]
    })
    expect(configFiles({ root })).toEqual([`${root}/a.json`, 'task.ts'])
  })

  it('should give the same list for the same root without reading the files again', () => {
    const root = tempDir()
    fs.outputJsonSync(upath.join(root, 'package.json'), { name: 'repo', workspaces: [] })
    fs.outputFileSync(upath.join(root, 'task.ts'), "import './a'\n")
    fs.outputFileSync(upath.join(root, 'a.ts'), '')
    const configFiles = withTaskCode(pathToFileURL(upath.join(root, 'task.ts')).href, [])
    const first = configFiles({ root })
    fs.removeSync(upath.join(root, 'a.ts'))
    expect(configFiles({ root })).toEqual(first)
  })
})
