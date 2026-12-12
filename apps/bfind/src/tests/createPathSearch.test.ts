import type { Config } from '../config'
import { FILE_LIST_FILENAME } from '../constants'
import type { SearchOptions } from '../actions/search/SearchOptions'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createPathSearch } from '../actions/search/paths/createPathSearch'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'node:fs'
import { it } from 'vitest'
import { makeTempDir } from './helpers/makeTempDir'
import { testConfig } from './helpers/testConfig'
import upath from 'upath'
import { vi } from 'vitest'

// Absolute on every OS: with a drive on Windows. The files are not there: the search reads only the index
const ROOT = upath.resolve('/bfind-project')

const NAMES = [
  '.env',
  'Makefile',
  'data/photo.JPG',
  'docs/README.md',
  'docs/guide.md',
  'src/App.test.ts',
  'src/app.ts',
  'src/components/Button.tsx',
  'src/components/button.css',
  'src/index.ts',
  'srcs/other.ts',
]

describe(createPathSearch.name, () => {
  const indexDirpath = makeTempDir('createPathSearch', {
    [FILE_LIST_FILENAME]: JSON.stringify(
      NAMES.map((name) => {
        return `${ROOT}/${name}`
      })
    ),
  })
  beforeAll(() => {
    vi.spyOn(process, 'cwd').mockReturnValue(ROOT)
  })
  afterAll(() => {
    vi.restoreAllMocks()
    fs.rmSync(indexDirpath, { recursive: true, force: true })
  })

  /** The names below the root of the paths found, with those found as they are when they are not below it. */
  function search(options: SearchOptions, settings: Partial<Config> = {}): string[] {
    const found = createPathSearch(testConfig(settings), indexDirpath)(options)
    return found.map((fspath) => {
      return fspath.startsWith(`${ROOT}/`) ? fspath.slice(ROOT.length + 1) : fspath
    })
  }

  it('should find every path without options, in the order of the index', () => {
    expect(search({})).toEqual(NAMES)
    expect(search({ path: [], ext: [], type: [] })).toEqual(NAMES)
  })

  describe('the terms of the path', () => {
    it('should find the paths that have every term, anywhere in them', () => {
      expect(search({ path: ['src', 'index'] })).toEqual(['src/index.ts'])
      expect(search({ path: ['x.t', 'src/'] })).toEqual(['src/index.ts'])
      expect(search({ path: ['zzz'] })).toEqual([])
    })

    it('should find a term by any of its alternatives, and skip a term without one', () => {
      expect(search({ path: ['index|guide', '|'] })).toEqual(['docs/guide.md', 'src/index.ts'])
    })

    it('should ignore case only when the config says so', () => {
      expect(search({ path: ['APP'] })).toEqual(['src/App.test.ts', 'src/app.ts'])
      expect(search({ path: ['App'] }, { caseInsensitive: false })).toEqual(['src/App.test.ts'])
    })
  })

  describe('the extensions', () => {
    it('should find the files of an extension, written in any case, with or without the dot', () => {
      expect(search({ ext: ['md'] })).toEqual(['docs/README.md', 'docs/guide.md'])
      expect(search({ ext: ['.MD'] })).toEqual(['docs/README.md', 'docs/guide.md'])
      expect(search({ ext: ['jpg'] }, { caseInsensitive: false })).toEqual(['data/photo.JPG'])
    })

    it('should find the files of any of the extensions, also as alternatives', () => {
      expect(search({ ext: ['css|tsx', 'jpg'] })).toEqual([
        'data/photo.JPG',
        'src/components/Button.tsx',
        'src/components/button.css',
      ])
    })

    it('should not narrow by an extension that is empty', () => {
      expect(search({ ext: [''] })).toEqual(NAMES)
    })

    it('should not take a part of an extension, nor the name of a file without one', () => {
      expect(search({ ext: ['ts'] })).not.toContain('src/components/Button.tsx')
      expect(search({ ext: ['env', 'makefile'] })).toEqual([])
    })
  })

  describe('the types', () => {
    it('should find the files of a type, by the name of the file', () => {
      expect(search({ type: ['make'] })).toEqual(['Makefile'])
      expect(search({ type: ['markdown|css'] })).toEqual([
        'docs/README.md',
        'docs/guide.md',
        'src/components/button.css',
      ])
    })

    it('should find the files of a type of the config', () => {
      expect(search({ type: ['mine'] }, { types: { mine: ['.env', '*.jpg'] } })).toEqual([
        '.env',
        'data/photo.JPG',
      ])
    })

    it('should find nothing for a type that is not known', () => {
      expect(search({ type: ['nosuch'] })).toEqual([])
      expect(search({ type: ['nosuch', 'make'] })).toEqual(['Makefile'])
    })
  })

  describe('the directory', () => {
    it('should find only what is in the directory or below it, not in one that starts with its name', () => {
      const inSrc = NAMES.filter((name) => {
        return name.startsWith('src/')
      })
      expect(search({ cwd: `${ROOT}/src` })).toEqual(inSrc)
      expect(search({ cwd: `${ROOT}/src/` })).toEqual(inSrc)
      expect(search({ cwd: `${ROOT}/sr` })).toEqual([])
    })

    it('should take a directory that is not absolute from the current working directory', () => {
      expect(search({ cwd: 'docs' })).toEqual(['docs/README.md', 'docs/guide.md'])
      expect(search({ cwd: '.' })).toEqual(NAMES)
    })

    it('should look for the terms only in the part of a path below the directory', () => {
      expect(search({ cwd: `${ROOT}/src`, path: ['src'] })).toEqual([])
      expect(search({ cwd: `${ROOT}/src`, path: ['index'] })).toEqual(['src/index.ts'])
    })
  })

  describe('relative', () => {
    it('should give the paths below the current working directory, relative to it', () => {
      const found = createPathSearch(testConfig(), indexDirpath)({ relative: true, path: ['guide'] })
      expect(found).toEqual(['docs/guide.md'])
    })

    it('should search another directory when one is given, relative to the current one still', () => {
      const found = createPathSearch(testConfig(), indexDirpath)({ relative: true, cwd: `${ROOT}/docs` })
      expect(found).toEqual(['docs/README.md', 'docs/guide.md'])
    })
  })

  describe('the glob', () => {
    it('should match a glob that is not absolute at any depth', () => {
      expect(search({ glob: '*.md' })).toEqual(['docs/README.md', 'docs/guide.md'])
      expect(search({ glob: 'components/*' })).toEqual(['src/components/Button.tsx', 'src/components/button.css'])
      expect(search({ glob: 'src/*.ts' })).toEqual(['src/App.test.ts', 'src/app.ts', 'src/index.ts'])
    })

    it('should match an absolute glob from the root of the path', () => {
      expect(search({ glob: `${ROOT}/docs/*` })).toEqual(['docs/README.md', 'docs/guide.md'])
      expect(search({ glob: `${ROOT}/*.md` })).toEqual([])
    })

    it('should match names that start with a dot, and take backslashes for slashes', () => {
      expect(search({ glob: '.*' })).toEqual(['.env'])
      expect(search({ glob: 'src\\*.ts' })).toEqual(['src/App.test.ts', 'src/app.ts', 'src/index.ts'])
    })

    it('should ignore case only when the config says so', () => {
      expect(search({ glob: '*.jpg' })).toEqual(['data/photo.JPG'])
      expect(search({ glob: '*.jpg' }, { caseInsensitive: false })).toEqual([])
    })

    it('should match in the part of a path below the directory searched', () => {
      expect(search({ cwd: `${ROOT}/src`, glob: 'components/*' })).toEqual([
        'src/components/Button.tsx',
        'src/components/button.css',
      ])
    })
  })

  it('should find what every option given asks for', () => {
    const options = {
      path: ['app'],
      ext: ['ts'],
      type: ['ts'],
      cwd: `${ROOT}/src`,
      glob: '*.test.*',
      relative: true,
    }
    expect(createPathSearch(testConfig(), indexDirpath)(options)).toEqual(['src/App.test.ts'])
  })
})
