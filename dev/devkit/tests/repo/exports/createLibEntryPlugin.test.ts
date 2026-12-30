import type { Options } from 'tsup'
import { createLibEntryPlugin } from '../../../src/repo/exports/createLibEntryPlugin'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import upath from 'upath'

const SRC = upath.resolve('src')

type OnResolve = (args: { kind: string; path: string; resolveDir: string }) => unknown

/** The callback that the plugin gives esbuild, for a build of an index, a value, a type and a side-effect entry. */
function onResolveOfPlugin(): OnResolve {
  let callback: OnResolve | undefined
  const build = {
    initialOptions: {
      entryPoints: {
        'index': './src/index.ts',
        'filter': './src/filter.ts',
        'types/Filter': './src/types/Filter.ts',
        'enable': './src/internal/enable.ts',
      },
    },
    onResolve: (_options: unknown, fn: OnResolve) => {
      callback = fn
    },
  }
  void createLibEntryPlugin().setup(build as never)
  return callback!
}

describe(createLibEntryPlugin.name, () => {
  const onResolve = onResolveOfPlugin()
  const resolve = (path: string, directory = SRC, kind = 'import-statement') => {
    return onResolve({ kind, path, resolveDir: directory })
  }

  it('should keep an import of an entry an import, of its built file', () => {
    expect(resolve('./filter')).toEqual({ path: './filter.js', external: true })
    expect(resolve('../filter', `${SRC}/internal`)).toEqual({ path: './filter.js', external: true })
    expect(resolve('../../filter.ts', `${SRC}/internal/deep`)).toEqual({ path: './filter.js', external: true })
    expect(resolve('../index', `${SRC}/internal`)).toEqual({ path: './index.js', external: true })
    expect(resolve('./types/Filter')).toEqual({ path: './types/Filter.js', external: true })
    expect(resolve('./enable', `${SRC}/internal`)).toEqual({ path: './enable.js', external: true })
    expect(resolve('./filter', SRC, 'dynamic-import')).toEqual({ path: './filter.js', external: true })
  })

  it('should leave an internal file to esbuild, also one named as an entry', () => {
    expect(resolve('./internal/helper')).toBeUndefined()
    expect(resolve('./filter', `${SRC}/internal`)).toBeUndefined()
    expect(resolve('../package.json')).toBeUndefined()
  })

  it('should leave the entries themselves to esbuild', () => {
    expect(resolve('./src/filter.ts', upath.dirname(SRC), 'entry-point')).toBeUndefined()
  })

  it('should be typed as a plugin that tsup takes', () => {
    expectTypeOf([createLibEntryPlugin()]).toExtend<NonNullable<Options['esbuildPlugins']>>()
  })
})
