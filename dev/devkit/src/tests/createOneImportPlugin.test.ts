import { createOneImportPlugin } from '../lib/build/createOneImportPlugin'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

type Callback = (args: { kind?: string; path: string }) => unknown

/** The callbacks that the plugin gives esbuild. */
function callbacksOfPlugin(imports: { name: string; file: string }[]) {
  const callbacks: { onResolve?: Callback; onLoad?: Callback } = {}
  const build = {
    onResolve: (_options: unknown, fn: Callback) => {
      callbacks.onResolve = fn
    },
    onLoad: (_options: unknown, fn: Callback) => {
      callbacks.onLoad = fn
    },
  }
  void createOneImportPlugin(imports).setup(build as never)
  return callbacks as Required<typeof callbacks>
}

describe(createOneImportPlugin.name, () => {
  const { onResolve, onLoad } = callbacksOfPlugin([
    { name: 'filter', file: '/repo/dist/filter.js' },
    { name: 'map', file: '/repo/dist/index.js' },
  ])

  it('should make of an entry a module with the import of its index', () => {
    expect(onResolve({ kind: 'entry-point', path: '1' })).toEqual({ path: '1', namespace: 'one-import' })
    expect(onLoad({ path: '1' })).toEqual({
      contents: 'export { map } from "/repo/dist/index.js"',
      resolveDir: '/repo/dist',
    })
  })

  it('should leave a file to esbuild and a package out, so that only the code of the lib counts', () => {
    for (const path of ['./filter.js', '../chunk.js', '/repo/dist/index.js']) {
      expect(onResolve({ kind: 'import-statement', path })).toBeUndefined()
    }
    for (const path of ['@bemoje/iter/map', 'es-toolkit', 'node:fs']) {
      expect(onResolve({ kind: 'import-statement', path })).toEqual({ path, external: true })
    }
  })
})
