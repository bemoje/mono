import { NOT_PUBLISHED_PREFIXES } from '../internal/NOT_PUBLISHED_PREFIXES'
import { SemanticExtnamePrefix } from '../SemanticExtnamePrefix'
import { TestExtnamePrefixes } from '../TestExtnamePrefixes'
import { Workspace } from '../Workspace'
import { afterAll } from 'vitest'
import { createDependencyGraph } from '../createDependencyGraph'
import { createLibIndexFiles } from '../createLibIndexFiles'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { hasExtnamePrefix } from '../hasExtnamePrefix'
import { isSourceFile } from '../isSourceFile'
import { isTestFile } from '../isTestFile'
import { it } from 'vitest'
import os from 'node:os'
import upath from 'upath'

/**
 * What a file with each prefix gets from the code that reads the prefixes: every prefix but `d` is left out of the
 * import graph, of what a lib publishes (`NOT_PUBLISHED_PREFIXES`, which the changeset status and the index of a lib
 * read) and of the index of a lib, and no file with a prefix is a source file.
 */
describe('SemanticExtnamePrefix', () => {
  const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'semantic-extname-prefix-')))
  afterAll(() => {
    return fs.removeSync(root)
  })
  fs.outputJsonSync(upath.join(root, 'package.json'), { name: 'fixture', workspaces: ['libs/*'] })
  fs.outputJsonSync(upath.join(root, 'libs/a/package.json'), { name: '@fix/a' })
  const prefixed = Object.values(SemanticExtnamePrefix).map((prefix) => {
    return `src/one.${prefix}.ts`
  })
  fs.outputFileSync(upath.join(root, 'libs/a/src/one.ts'), 'export const one = 1\n')
  for (const file of prefixed) {
    fs.outputFileSync(upath.join(root, 'libs/a', file), "import { one } from './one'\nexport const other = one\n")
  }

  it('should name spec and config besides the others', () => {
    expect(Object.values(SemanticExtnamePrefix)).toEqual([
      'd',
      'test',
      'spec',
      'example',
      'benchmark',
      'config',
      'temp',
    ])
  })

  it('should find each prefix in a file name, and make no such file a source file', () => {
    for (const file of prefixed) {
      expect(hasExtnamePrefix(file), file).toBe(true)
      expect(isSourceFile(file), file).toBe(false)
    }
    expect(isSourceFile('src/one.ts')).toBe(true)
  })

  it('should count every prefix but d as not published', () => {
    expect(NOT_PUBLISHED_PREFIXES).toEqual(
      Object.values(SemanticExtnamePrefix).filter((prefix) => {
        return prefix !== 'd'
      })
    )
    expect(hasExtnamePrefix('src/one.spec.ts', NOT_PUBLISHED_PREFIXES)).toBe(true)
    expect(hasExtnamePrefix('src/one.config.ts', NOT_PUBLISHED_PREFIXES)).toBe(true)
    expect(hasExtnamePrefix('src/one.d.ts', NOT_PUBLISHED_PREFIXES)).toBe(false)
  })

  it('should leave every prefixed file but a declaration file out of the exports of a lib', () => {
    const { indexTs, exports } = createLibIndexFiles(Workspace.read('libs/a', root)!)
    // one.d.ts exports no name of its own (one.d is no name), so the index has no line for it
    expect(indexTs).toBe("export { one } from './one'\n")
    expect(Object.keys(exports)).toEqual(['.', './one', './one.d'])
  })

  it('should leave every prefixed file out of the import graph, and the tests in only when asked', async () => {
    const graph = await createDependencyGraph({ root })
    expect([...graph.modules.keys()]).toEqual(['libs/a/src/one.ts'])
    const withTests = await createDependencyGraph({ root, includeTests: true })
    expect([...withTests.modules.keys()].sort()).toEqual([
      'libs/a/src/one.spec.ts',
      'libs/a/src/one.test.ts',
      'libs/a/src/one.ts',
    ])
  })

  describe('a test, by its prefix', () => {
    it('should be marked by test and spec alike, and by nothing else', () => {
      expect(TestExtnamePrefixes).toEqual(['test', 'spec'])
      const tests = prefixed.filter((file) => {
        return isTestFile(file)
      })
      expect(tests).toEqual(['src/one.test.ts', 'src/one.spec.ts'])
    })

    it('should be among the test files of a workspace, as a spec file', () => {
      const files = Workspace.read('libs/a', root)!
        .files()
        .filter((file) => {
          return isTestFile(file)
        })
        .map((file) => {
          return upath.basename(file)
        })
      expect(files.sort()).toEqual(['one.spec.ts', 'one.test.ts'])
    })
  })
})
