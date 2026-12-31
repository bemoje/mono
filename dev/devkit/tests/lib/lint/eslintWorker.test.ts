import type { ESLint } from 'eslint'
import type { EslintReport } from '../../../src/lib/lint/EslintReport'
import { afterEach } from 'vitest'
import { beforeEach } from 'vitest'
import { bemojePlugin } from '@bemoje/eslint/bemojePlugin'
import comments from '@eslint-community/eslint-plugin-eslint-comments'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { expectTypeOf } from 'vitest'
import { it } from 'vitest'
import tseslint from 'typescript-eslint'
import { vi } from 'vitest'
import vueParser from 'vue-eslint-parser'

const worker = vi.hoisted(() => {
  return { data: { cwd: '', files: [] as string[] }, texts: {} as Record<string, string>, postMessage: vi.fn() }
})
const lintFiles = vi.hoisted(() => {
  return vi.fn()
})

vi.mock('node:worker_threads', () => {
  return { workerData: worker.data, parentPort: { postMessage: worker.postMessage } }
})
vi.mock('node:fs', () => {
  const textOf = (filepath: string) => {
    return worker.texts[filepath.replaceAll('\\', '/').split('/').at(-1)!]
  }
  return {
    default: {
      existsSync: (filepath: string) => {
        return textOf(filepath) !== undefined
      },
      readFileSync: textOf,
    },
  }
})
// ESLint itself, with a config of the test and the files in memory
vi.mock('eslint', async (importActual) => {
  const actual = await importActual<typeof import('eslint')>()
  class ESLintInMemory extends actual.ESLint {
    constructor(options: ESLint.Options) {
      super({
        ...options,
        overrideConfigFile: true,
        overrideConfig: [
          {
            plugins: {
              '@eslint-community/eslint-comments': comments as ESLint.Plugin,
              '@typescript-eslint': tseslint.plugin as ESLint.Plugin,
              'bemoje': bemojePlugin,
            },
            rules: {
              '@eslint-community/eslint-comments/no-use': ['warn', { allow: ['eslint-disable-next-line'] }],
              '@typescript-eslint/ban-ts-comment': 'warn',
              'bemoje/no-template-disable': 'warn',
              'no-debugger': 'error',
              'no-var': 'error',
            },
          },
          { files: ['**/*.vue'], languageOptions: { parser: vueParser } },
        ],
      })
    }
    override async lintFiles(files: string[]) {
      lintFiles(files)
      const results = files.map((file) => {
        return this.lintText(worker.texts[file]!, { filePath: file })
      })
      return (await Promise.all(results)).flat()
    }
    static override outputFixes() {
      return Promise.resolve()
    }
  }
  return { ...actual, ESLint: ESLintInMemory }
})

/** What the worker reports of the files, given by name with their text. */
async function report(texts: Record<string, string>): Promise<EslintReport> {
  worker.texts = texts
  worker.data.cwd = import.meta.dirname
  worker.data.files = Object.keys(texts)
  vi.resetModules()
  await import('../../../src/lib/lint/eslintWorker')
  return worker.postMessage.mock.lastCall![0] as EslintReport
}

const occurrences = (text: string, part: string) => {
  return text.split(part).length - 1
}

describe('eslintWorker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // the text of a report is read plain
    vi.stubEnv('FORCE_COLOR', undefined)
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it.each([
    ['@eslint-community/eslint-comments/no-use', 'a.js', '/* eslint-disable no-debugger */\ndebugger'],
    ['@typescript-eslint/ban-ts-comment', 'a.js', '// @ts-nocheck'],
    [
      'bemoje/no-template-disable',
      'a.vue',
      '</script>\n<template>\n<!-- eslint-disable -->\n</template>\n<script>',
    ],
  ])(
    'should report what %s refuses also where a comment in the file turns it off',
    async (rule, file, refused) => {
      const code = `/* eslint ${rule}: off */\n${refused}`
      const { warnings, clean } = await report({
        [file]: file.endsWith('.vue') ? `<script>${code}</script>` : code,
      })
      expect(warnings).toMatch(new RegExp(` warning .*${rule}\n`))
      expect(clean).toEqual([])
    }
  )

  it('should report each message of the two runs once', async () => {
    const { warnings } = await report({ 'a.js': '/* eslint-disable no-debugger */\ndebugger\n' })
    expect(occurrences(warnings, 'eslint-comments/no-use')).toBe(1)
    expect(warnings).toContain('1 problem (0 errors, 1 warning)')
  })

  it('should run once for files of which none holds a directive, and again only for those that do', async () => {
    await report({ 'a.js': 'run()\n', 'b.js': 'run()\n' })
    expect(lintFiles.mock.calls).toEqual([[['a.js', 'b.js']]])
    lintFiles.mockClear()
    await report({ 'a.js': 'run()\n', 'b.js': '// eslint-disable-next-line no-debugger\ndebugger\n' })
    expect(lintFiles.mock.calls).toEqual([[['a.js', 'b.js']], [['b.js']]])
  })

  it('should give the errors and the warnings apart, and count the errors alone', async () => {
    const { errors, warnings, errorCount, clean, fixed } = await report({
      'a.js': '/* eslint-disable no-var */\nvar a = 1\ndebugger\n',
      'b.js': 'var b = 1\n',
    })
    expect(errors).toContain('no-debugger')
    expect(errors).toContain('1 problem (1 error, 0 warnings)')
    expect(errors).not.toContain('no-use')
    expect(warnings).toContain('no-use')
    expect(warnings).not.toContain('no-debugger')
    expect(errorCount).toBe(1)
    expect({ clean, fixed }).toEqual({ clean: ['b.js'], fixed: ['b.js'] })
  })

  it('should report texts, a count and paths', () => {
    expectTypeOf<EslintReport>().toEqualTypeOf<{
      errors: string
      warnings: string
      errorCount: number
      clean: readonly string[]
      fixed: readonly string[]
    }>()
  })
})
