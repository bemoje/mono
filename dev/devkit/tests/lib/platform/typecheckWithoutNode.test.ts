import type { NodeTie } from '../../../src/lib/platform/NodeTie'
import type ts from 'typescript'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { getRepoRootDirpath } from '../../../src/repo/workspaces/getRepoRootDirpath'
import { it } from 'vitest'
import { typecheckWithoutNode } from '../../../src/lib/platform/typecheckWithoutNode'
import upath from 'upath'
import { vi } from 'vitest'

const texts = vi.hoisted(() => {
  return new Map<string, string>()
})

// The compiler, with the files of the test beside those on disk
vi.mock('typescript', async (importActual) => {
  const { default: actual } = await importActual<{ default: typeof ts }>()
  const createCompilerHost: typeof ts.createCompilerHost = (options) => {
    const host = actual.createCompilerHost(options)
    const { fileExists, readFile, getSourceFile } = host
    host.fileExists = (file) => {
      return texts.has(file) || fileExists(file)
    }
    host.readFile = (file) => {
      return texts.get(file) ?? readFile(file)
    }
    host.getSourceFile = (file, version, ...rest) => {
      const text = texts.get(file)
      return text === undefined
        ? getSourceFile.call(host, file, version, ...rest)
        : actual.createSourceFile(file, text, version, true)
    }
    host.directoryExists = undefined
    return host
  }
  return { default: { ...actual, createCompilerHost } }
})

/** The ties of a lib of one source file and the example it links to. */
function tiesOf(source: string, example: string): NodeTie[] | undefined {
  const root = upath.toUnix(getRepoRootDirpath())
  const link = "import type * as example from '../examples/a.example'"
  texts.set(`${root}/libs/none/src/a.ts`, `${source}${link}\n`)
  texts.set(`${root}/libs/none/examples/a.example.ts`, example)
  const files = new Map([['none', ['libs/none/src/a.ts']]])
  return typecheckWithoutNode(['none'], files, new Map([['none', new Set<string>()]])).get('none')
}

const USES_NODE = '/// <reference types="node" />\nexport const cwd = process.cwd()\n'

// Each call builds a TypeScript program, which takes longer than a test may while every test of the repo runs
describe(typecheckWithoutNode.name, { timeout: 30_000 }, () => {
  it('should not tie a lib to node through an example it links to', () => {
    expect(tiesOf('export const a = 1\n', USES_NODE)).toEqual([])
  })

  it('should tie a lib to node through its own source', () => {
    expect(tiesOf('export const a = process.cwd()\n', 'export {}')).toEqual([
      expect.objectContaining({ kind: 'typecheck', file: 'libs/none/src/a.ts', line: 1 }),
    ])
    expect(tiesOf(USES_NODE, 'export {}')).toEqual([expect.objectContaining({ kind: 'node-types' })])
  })

  it('should give the ties by lib', () => {
    expectTypeOf(typecheckWithoutNode).returns.toEqualTypeOf<Map<string, NodeTie[]>>()
  })
})
