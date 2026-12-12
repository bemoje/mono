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
    expect(search({ filepath: [], ext: [] })).toEqual(NAMES)
  })

  describe('the globs of the path', () => {
    it('should find the paths that have every plain glob, anywhere in them', () => {
      expect(search({ filepath: ['src', 'index'] })).toEqual(['src/index.ts'])
      expect(search({ filepath: ['x.t', 'src/'] })).toEqual(['src/index.ts'])
      expect(search({ filepath: ['zzz'] })).toEqual([])
    })

    it('should find a glob by any of its alternatives, and skip a glob without one', () => {
      expect(search({ filepath: ['index|guide', '|'] })).toEqual(['docs/guide.md', 'src/index.ts'])
      expect(search({ filepath: ['guide|src/*.tsx|*.css'] })).toEqual([
        'docs/guide.md',
        'src/components/button.css',
      ])
    })

    it('should ignore case only when the config says so', () => {
      expect(search({ filepath: ['APP'] })).toEqual(['src/App.test.ts', 'src/app.ts'])
      expect(search({ filepath: ['App'] }, { caseInsensitive: false })).toEqual(['src/App.test.ts'])
      expect(search({ filepath: ['*.jpg'] })).toEqual(['data/photo.JPG'])
      expect(search({ filepath: ['*.jpg'] }, { caseInsensitive: false })).toEqual([])
    })

    it('should match a glob with wildcards to the end of the path, at any depth', () => {
      expect(search({ filepath: ['*.md'] })).toEqual(['docs/README.md', 'docs/guide.md'])
      expect(search({ filepath: ['*.ts'] })).not.toContain('src/components/Button.tsx')
      expect(search({ filepath: ['components/*'] })).toEqual([
        'src/components/Button.tsx',
        'src/components/button.css',
      ])
      expect(search({ filepath: ['src/*.ts'] })).toEqual(['src/App.test.ts', 'src/app.ts', 'src/index.ts'])
      expect(search({ filepath: ['src/**'] })).not.toContain('srcs/other.ts')
      expect(search({ filepath: ['sr*'] })).toEqual([])
    })

    it('should match an absolute glob from the root of the path', () => {
      expect(search({ filepath: [`${ROOT}/docs/*`] })).toEqual(['docs/README.md', 'docs/guide.md'])
      expect(search({ filepath: [`${ROOT}/*.md`] })).toEqual([])
    })

    it('should match names that start with a dot, and take backslashes for slashes', () => {
      expect(search({ filepath: ['.*'] })).toEqual(['.env'])
      expect(search({ filepath: ['src\\*.ts'] })).toEqual(['src/App.test.ts', 'src/app.ts', 'src/index.ts'])
      expect(search({ filepath: ['src\\index'] })).toEqual(['src/index.ts'])
    })

    it('should find nothing, and not throw, by a glob that is not typed to its end', () => {
      for (const glob of ['[', '(', '{a,', 'src/(', '!(', '@(a|', '[a-', '+(', '{a..', '**/(']) {
        expect(search({ filepath: [glob] }), glob).toEqual([])
        expect(search({ filepath: ['src'], ignoreFilepath: [glob] }), glob).toHaveLength(6)
      }
    })

    it('should find the paths that have every glob, plain or not', () => {
      expect(search({ filepath: ['app', '*.ts'] })).toEqual(['src/App.test.ts', 'src/app.ts'])
      expect(search({ filepath: ['docs', '*.ts'] })).toEqual([])
    })
  })

  describe('the globs to ignore', () => {
    it('should leave out the paths that have any of them, plain or not', () => {
      expect(search({ filepath: ['src/'], ignoreFilepath: ['components', '*.test.ts'] })).toEqual([
        'src/app.ts',
        'src/index.ts',
      ])
      expect(search({ filepath: ['src/'], ignoreFilepath: ['components|app'] })).toEqual(['src/index.ts'])
      expect(search({ ignoreFilepath: ['src', 'docs', 'data'] })).toEqual(['.env', 'Makefile'])
    })

    it('should ignore nothing by a glob without an alternative', () => {
      expect(search({ ignoreFilepath: ['', '|'] })).toEqual(NAMES)
    })

    it('should ignore a glob of the path that starts with !, and want one to ignore that does', () => {
      expect(search({ filepath: ['src/', '!components', '!*.test.ts'] })).toEqual(['src/app.ts', 'src/index.ts'])
      expect(search({ filepath: ['!*.ts', '!*.tsx', 'src'] })).toEqual(['src/components/button.css'])
      expect(search({ ignoreFilepath: ['!docs'] })).toEqual(['docs/README.md', 'docs/guide.md'])
    })

    it('should ignore case only when the config says so', () => {
      expect(search({ filepath: ['src/'], ignoreFilepath: ['APP', 'COMPONENTS'] })).toEqual(['src/index.ts'])
      expect(search({ filepath: ['src/a'], ignoreFilepath: ['App'] }, { caseInsensitive: false })).toEqual([
        'src/app.ts',
      ])
    })
  })

  describe('the globs of the name', () => {
    it('should find the files whose name has every glob: a plain one anywhere in it, one with wildcards whole', () => {
      expect(search({ basename: ['app'] })).toEqual(['src/App.test.ts', 'src/app.ts'])
      expect(search({ basename: ['*.test.ts'] })).toEqual(['src/App.test.ts'])
      expect(search({ basename: ['app', '*.ts'] })).toEqual(['src/App.test.ts', 'src/app.ts'])
      expect(search({ basename: ['*.t'] })).toEqual([])
    })

    it('should not take a part of the path that is no name of the file', () => {
      expect(search({ basename: ['src'] })).toEqual([])
      expect(search({ basename: ['components/*'] })).toEqual([])
      expect(search({ basename: ['docs|guide'] })).toEqual(['docs/guide.md'])
    })

    it('should leave out a file whose name has any glob to ignore, also as !glob among the others', () => {
      expect(search({ filepath: ['src/'], ignoreBasename: ['*.test.*', 'index'] })).toEqual([
        'src/app.ts',
        'src/components/Button.tsx',
        'src/components/button.css',
      ])
      expect(search({ filepath: ['docs'], basename: ['!readme'] })).toEqual(['docs/guide.md'])
    })

    it('should ignore case only when the config says so, and not mind the directory searched', () => {
      expect(search({ basename: ['BUTTON'] })).toEqual(['src/components/Button.tsx', 'src/components/button.css'])
      expect(search({ basename: ['Button'] }, { caseInsensitive: false })).toEqual(['src/components/Button.tsx'])
      expect(search({ cwd: `${ROOT}/src`, basename: ['*.ts'] })).toEqual([
        'src/App.test.ts',
        'src/app.ts',
        'src/index.ts',
      ])
    })
  })

  describe('the extensions', () => {
    it('should find the files of an extension, written with or without the dot, in any case', () => {
      expect(search({ ext: ['md'] })).toEqual(['docs/README.md', 'docs/guide.md'])
      expect(search({ ext: ['.MD'] })).toEqual(['docs/README.md', 'docs/guide.md'])
      expect(search({ ext: ['jpg'] }, { caseInsensitive: false })).toEqual(['data/photo.JPG'])
    })

    it('should find the files of any of the extensions', () => {
      expect(search({ ext: ['css', '.tsx', 'jpg'] })).toEqual([
        'data/photo.JPG',
        'src/components/Button.tsx',
        'src/components/button.css',
      ])
    })

    it('should not narrow by an extension that is empty', () => {
      expect(search({ ext: ['', '.'] })).toEqual(NAMES)
    })

    it('should not take a part of an extension, nor the name of a file without one, nor alternatives', () => {
      expect(search({ ext: ['ts'] })).not.toContain('src/components/Button.tsx')
      expect(search({ ext: ['env', 'makefile'] })).toEqual([])
      expect(search({ ext: ['css|tsx'] })).toEqual([])
    })
  })

  describe('the extensions to ignore', () => {
    it('should leave out the files of any of them, and keep those without an extension', () => {
      expect(search({ ignoreExt: ['ts', 'tsx', '.MD', 'css'] })).toEqual(['.env', 'Makefile', 'data/photo.JPG'])
      expect(search({ ext: ['ts', 'md'], ignoreExt: ['ts'] })).toEqual(['docs/README.md', 'docs/guide.md'])
    })

    it('should ignore nothing by an extension that is empty', () => {
      expect(search({ ignoreExt: ['', '.'] })).toEqual(NAMES)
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

    it('should look for the globs only in the part of a path below the directory', () => {
      expect(search({ cwd: `${ROOT}/src`, filepath: ['src'] })).toEqual([])
      expect(search({ cwd: `${ROOT}/src`, filepath: ['index'] })).toEqual(['src/index.ts'])
      expect(search({ cwd: `${ROOT}/src`, filepath: ['components/*'] })).toEqual([
        'src/components/Button.tsx',
        'src/components/button.css',
      ])
      expect(search({ cwd: `${ROOT}/src`, filepath: ['src/*'] })).toEqual([])
    })

    it('should look for an absolute glob in all of the path', () => {
      expect(search({ cwd: `${ROOT}/src`, filepath: [`${ROOT}/src/*.ts`] })).toHaveLength(3)
      expect(search({ cwd: `${ROOT}/src`, filepath: [`${ROOT}/docs/*`] })).toEqual([])
    })

    it('should ignore only by the part of a path below the directory', () => {
      expect(search({ cwd: `${ROOT}/src`, ignoreFilepath: ['src', 'bfind', 'test'] })).toEqual([
        'src/app.ts',
        'src/components/Button.tsx',
        'src/components/button.css',
        'src/index.ts',
      ])
      expect(search({ cwd: `${ROOT}/src`, ignoreFilepath: ['components/*', `${ROOT}/src/a*`] })).toEqual([
        'src/index.ts',
      ])
    })
  })

  describe('relative', () => {
    it('should give the paths below the current working directory, relative to it', () => {
      const found = createPathSearch(testConfig(), indexDirpath)({ relative: true, filepath: ['guide'] })
      expect(found).toEqual(['docs/guide.md'])
    })

    it('should search another directory when one is given, relative to the current one still', () => {
      const found = createPathSearch(testConfig(), indexDirpath)({ relative: true, cwd: `${ROOT}/docs` })
      expect(found).toEqual(['docs/README.md', 'docs/guide.md'])
    })
  })

  it('should find what every option given asks for', () => {
    const options = {
      filepath: ['app', '*.ts'],
      ignoreFilepath: ['index'],
      ext: ['ts'],
      ignoreExt: ['css'],
      cwd: `${ROOT}/src`,
      relative: true,
    }
    expect(createPathSearch(testConfig(), indexDirpath)(options)).toEqual(['src/App.test.ts', 'src/app.ts'])
  })
})
