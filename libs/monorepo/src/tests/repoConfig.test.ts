// repo.config.ts is read as text
// @reads repo.config.ts

import type { Node } from 'typescript'
import type { RepoConfig } from '../types/RepoConfig'
import { ESLint } from 'eslint'
import { describe } from 'vitest'
import eslintConfig from '../../../../eslint.config.ts'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '../getRepoRootDirpath'
import { it } from 'vitest'
import { loadTypescript } from '../internal/loadTypescript'
import repo from '../../../../repo.config.ts'
import upath from 'upath'

describe('repo.config.ts', () => {
  it('should import nothing at run time from the workspaces: each of its imports is of types only', () => {
    const ts = loadTypescript()
    const filepath = upath.join(getRepoRootDirpath(), repo.paths.repoConfig)
    const source = ts.createSourceFile(filepath, fs.readFileSync(filepath, 'utf8'), ts.ScriptTarget.Latest, true)
    const runtimeImports: string[] = []
    const visit = (node: Node) => {
      const isImportDeclaration = ts.isImportDeclaration(node) && !node.importClause?.isTypeOnly
      const isReExport = ts.isExportDeclaration(node) && node.moduleSpecifier !== undefined && !node.isTypeOnly
      const isImportCall =
        ts.isCallExpression(node) &&
        (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
          (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
      if (isImportDeclaration || isReExport || isImportCall) {
        runtimeImports.push(node.getText(source))
      }
      ts.forEachChild(node, visit)
    }
    visit(source)
    expect(runtimeImports).toEqual([])
    expect(source.statements.some(ts.isImportDeclaration)).toBe(true)
  })

  it('should type each value as its literal: paths.cache is .cache, and the tag ts is **/*.{ts,tsx,mts,cts}', () => {
    expectTypeOf(repo.paths.cache).toEqualTypeOf<'.cache'>()
    expectTypeOf(repo.paths.caches.eslint).toEqualTypeOf<'.cache/eslint'>()
    expectTypeOf(repo.workspace.entry).toEqualTypeOf<{ readonly lib: 'index.ts'; readonly app: 'main.ts' }>()
    expectTypeOf(repo.kinds).toEqualTypeOf<{ readonly lib: 'libs'; readonly app: 'apps' }>()
    expectTypeOf(repo.tags.ts).toEqualTypeOf<'**/*.{ts,tsx,mts,cts}'>()
    expectTypeOf(repo.tools.typescript.checker).toEqualTypeOf<'vue-tsc'>()
    // @ts-expect-error the cache is the one name that it says, not any text
    expectTypeOf(repo.paths.cache).toEqualTypeOf<string>()
    expect(repo.paths.cache).toBe('.cache')
    expect(repo.tags.ts).toBe('**/*.{ts,tsx,mts,cts}')
  })

  describe('a name of a tag that no tag has', () => {
    const tagsOf = <Tag extends string>(tags: RepoConfig<Tag>['tags']) => {
      return tags
    }
    const filesOf = (query: RepoConfig<'a'>['tools']['eslint']['files']) => {
      return query
    }
    const configuredByOf = (names: RepoConfig<'a'>['tools']['typescript']['configuredBy']) => {
      return names
    }

    it('should fail to typecheck in any, and not for a tag it declares or one that devkit provides', () => {
      expect(tagsOf({ a: 'x', b: { any: ['a', 'ignored'] } })).toBeDefined()
      // @ts-expect-error nope is declared by no tag, and devkit provides none of that name
      expect(tagsOf({ a: { any: ['nope'] } })).toBeDefined()
    })

    it('should fail to typecheck in a query of the files of a tool, and not for a tag it declares or one that devkit provides', () => {
      expect(filesOf(['a', '!ignored'])).toEqual(['a', '!ignored'])
      // @ts-expect-error nope is declared by no tag, and devkit provides none of that name
      expect(filesOf(['nope'])).toEqual(['nope'])
    })

    it('should fail to typecheck in configuredBy, and not for a tag it declares or one that devkit provides', () => {
      expect(configuredByOf(['a', 'lib'])).toEqual(['a', 'lib'])
      // @ts-expect-error nope is declared by no tag, and devkit provides none of that name
      expect(configuredByOf(['nope'])).toEqual(['nope'])
    })
  })

  describe('only the workspaces of the tag devkit import it (ESLint, mono/repo-config)', () => {
    const IMPORT = "import repo from '../../../repo.config.ts'\nexport default repo\n"
    // The config is the real one, and the one rule runs: the rules that need type information would make a program of
    // the whole repo. It is imported here: ESLint would load the code of the libs a second time, past vitest, and the
    // coverage of those files would be wrong
    const eslint = new ESLint({
      cwd: getRepoRootDirpath(),
      overrideConfigFile: true,
      overrideConfig: [...eslintConfig, { languageOptions: { parserOptions: { project: false } } }],
      ruleFilter: ({ ruleId }) => {
        return ruleId === 'no-restricted-imports'
      },
    })

    const messagesOf = async (file: string) => {
      const [result] = await eslint.lintText(IMPORT, { filePath: upath.join(getRepoRootDirpath(), file) })
      return result.messages.filter(({ ruleId }) => {
        return ruleId === 'no-restricted-imports'
      })
    }

    it('should be imported by no workspace but those of the tag devkit: ESLint fails on it (mono/repo-config)', async () => {
      for (const file of ['apps/work/src/a.ts', 'apps/bfind/src/a.ts', 'libs/fs/src/a.ts', 'libs/tags/src/a.ts']) {
        const [message, ...others] = await messagesOf(file)
        expect(others, file).toEqual([])
        expect(message?.message, file).toContain(
          'Only devkit, libs/monorepo and the configs of the root import repo.config.ts.'
        )
      }
      for (const file of [
        'apps/devkit/src/a.ts',
        'libs/monorepo/src/a.ts',
        'vitest.config.ts',
        'knip.config.ts',
      ]) {
        expect(await messagesOf(file), file).toEqual([])
      }
    }, 60_000)

    it('should fail for a test of such a workspace too', async () => {
      expect(await messagesOf('libs/fs/src/tests/a.test.ts')).toHaveLength(1)
    }, 60_000)
  })
})
