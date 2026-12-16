// The files that cannot import repo.config.ts, of this repo, and what getWorkspaces and the tags read of it
// @reads package.json tsconfig.json tsconfig.paths.json .gitignore **/package.json **/tsconfig.json

import { afterAll } from 'vitest'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getCopiedNameProblems } from '../getCopiedNameProblems'
import { getRepoRootDirpath } from '../getRepoRootDirpath'
import { getRepoTags } from '../getRepoTags'
import { it } from 'vitest'
import os from 'node:os'
import repo from '../../../../repo.config.ts'
import upath from 'upath'

describe(getCopiedNameProblems.name, () => {
  const roots: string[] = []
  afterAll(() => {
    return roots.forEach((root) => {
      return fs.removeSync(root)
    })
  })

  /** A repo with files that write every name as repo.config.ts does, and the files given instead of those. */
  const problemsOf = (instead: Record<string, unknown> = {}) => {
    const files: Record<string, unknown> = {
      'package.json': { name: 'fixture', workspaces: ['libs/*', 'apps/*'] },
      'tsconfig.json': tsconfig(),
      'tsconfig.paths.json': { compilerOptions: { paths: { '@fix/a': ['./libs/a/src/index.ts'] } } },
      '.gitignore': 'node_modules/\ndist\n.dist\n.cache\n',
      'libs/a/package.json': { name: '@fix/a' },
      'libs/a/tsconfig.json': { extends: '../../tsconfig.json' },
      ...instead,
    }
    const root = upath.normalize(fs.mkdtempSync(upath.join(os.tmpdir(), 'copied-names-')))
    roots.push(root)
    for (const [file, content] of Object.entries(files)) {
      if (content !== null) {
        fs.outputFileSync(upath.join(root, file), typeof content === 'string' ? content : JSON.stringify(content))
      }
    }
    return getCopiedNameProblems(root, getRepoTags(root, repo).tags)
  }
  const keysOf = (problems: ReturnType<typeof problemsOf>) => {
    return problems.map(({ file, key }) => {
      return `${file}: ${key}`
    })
  }

  it('should find no problem in this repo', () => {
    const root = getRepoRootDirpath()
    const problems = getCopiedNameProblems(root, getRepoTags(root, repo).tags)
    expect(
      problems.map(({ message }) => {
        return message
      })
    ).toEqual([])
  })

  it('should find no problem in a repo whose files write the names as repo.config.ts does', () => {
    expect(problemsOf()).toEqual([])
  })

  it('should name package.json when its workspaces are not the folders of kinds, and not when they are, in any order', () => {
    const named = (workspaces: unknown) => {
      return keysOf(problemsOf({ 'package.json': { name: 'fixture', workspaces } }))
    }
    expect(named(['apps/*', 'libs/*'])).toEqual([])
    expect(named(['libs/*'])).toEqual(['package.json: workspaces'])
    expect(named(['libs/*', 'apps/*', 'tools/*'])).toEqual(['package.json: workspaces'])
    expect(named(['libs/*', 'tools/*'])).toEqual(['package.json: workspaces'])
    expect(named({ packages: ['libs/*', 'apps/*'] })).toEqual(['package.json: workspaces'])
  })

  it('should name tsconfig.json when it extends another file than tsconfig.paths.json, and not when it extends that', () => {
    const named = (extended: unknown) => {
      return keysOf(problemsOf({ 'tsconfig.json': { ...tsconfig(), extends: extended } }))
    }
    expect(named('./tsconfig.paths.json')).toEqual([])
    expect(named('./tsconfig.base.json')).toEqual(['tsconfig.json: extends'])
    expect(named(undefined)).toEqual(['tsconfig.json: extends'])
  })

  it('should name tsconfig.json when its tsBuildInfoFile is outside the cache, or not there, and not when it is in it', () => {
    const named = (tsBuildInfoFile: unknown) => {
      return keysOf(problemsOf({ 'tsconfig.json': { ...tsconfig(), compilerOptions: { tsBuildInfoFile } } }))
    }
    expect(named('.cache/tsbuildinfo')).toEqual([])
    expect(named('.tsbuild/tsbuildinfo')).toEqual(['tsconfig.json: compilerOptions.tsBuildInfoFile'])
    expect(named('.cachefoo/tsbuildinfo')).toEqual(['tsconfig.json: compilerOptions.tsBuildInfoFile'])
    expect(named(undefined)).toEqual(['tsconfig.json: compilerOptions.tsBuildInfoFile'])
    expect(keysOf(problemsOf({ 'tsconfig.json': { ...tsconfig(), compilerOptions: undefined } }))).toEqual([
      'tsconfig.json: compilerOptions.tsBuildInfoFile',
    ])
  })

  it('should name tsconfig.json for each build folder that its exclude leaves in, and not when it leaves both out', () => {
    const named = (exclude: unknown) => {
      return problemsOf({ 'tsconfig.json': { ...tsconfig(), exclude } }).map(({ message }) => {
        return message
      })
    }
    expect(named(['**/dist/', '**/.dist/', 'other'])).toEqual([])
    expect(named(['**/dist/'])).toEqual([
      'tsconfig.json: exclude is ["**/dist/"], and repo.config.ts says the builds, **/.dist/.',
    ])
    expect(named(['**/.dist/'])).toEqual([
      'tsconfig.json: exclude is ["**/.dist/"], and repo.config.ts says the builds, **/dist/.',
    ])
    expect(named([])).toHaveLength(2)
    expect(named(undefined)).toHaveLength(2)
    expect(named('**/dist/')).toHaveLength(2)
  })

  it('should name each path of tsconfig.paths.json that is not the entry file of a lib, and not one that is', () => {
    const paths = (compilerOptions: unknown) => {
      return keysOf(problemsOf({ 'tsconfig.paths.json': { compilerOptions } }))
    }
    expect(paths({ paths: { '@fix/a': ['./libs/a/src/index.ts'], '@fix/b': './libs/b/src/index.ts' } })).toEqual(
      []
    )
    expect(
      paths({
        paths: {
          '@fix/a': ['./libs/a/src/index.ts'],
          '@fix/b': ['./libs/b/src/main.ts'],
          '@fix/c': ['./libs/c/src/index.ts/x'],
          '@fix/d': [],
        },
      })
    ).toEqual([
      'tsconfig.paths.json: compilerOptions.paths.@fix/b',
      'tsconfig.paths.json: compilerOptions.paths.@fix/c',
      'tsconfig.paths.json: compilerOptions.paths.@fix/d',
    ])
    expect(paths({})).toEqual([])
    expect(paths(undefined)).toEqual([])
  })

  it('should name the tsconfig.json of a workspace that extends another file than that of the root, and not one that extends it', () => {
    const named = (extended: unknown) => {
      return keysOf(problemsOf({ 'libs/a/tsconfig.json': { extends: extended } }))
    }
    expect(named('../../tsconfig.json')).toEqual([])
    expect(named('../tsconfig.json')).toEqual(['libs/a/tsconfig.json: extends'])
    expect(named('./tsconfig.base.json')).toEqual(['libs/a/tsconfig.json: extends'])
  })

  it('should leave out the tsconfig.json of a workspace that extends nothing, or is not there', () => {
    expect(problemsOf({ 'libs/a/tsconfig.json': { compilerOptions: {} } })).toEqual([])
    expect(problemsOf({ 'libs/a/tsconfig.json': null })).toEqual([])
  })

  it('should name .gitignore for each of the builds, the cache and the installed packages that git does not ignore, and not when it ignores them', () => {
    const named = (gitignore: string) => {
      return keysOf(problemsOf({ '.gitignore': gitignore }))
    }
    expect(named('node_modules/\ndist\n.dist\n.cache\n')).toEqual([])
    expect(named('node_modules/\ndist/\n.dist/\n.cache/\n')).toEqual([])
    expect(named('node_modules/\n.dist\n.cache\n')).toEqual(['.gitignore: libs/any/dist'])
    expect(named('')).toEqual([
      '.gitignore: .dist',
      '.gitignore: .cache',
      '.gitignore: node_modules',
      '.gitignore: libs/any/dist',
    ])
  })

  it('should say in each problem the file, the key, what the file writes and what repo.config.ts says', () => {
    const [problem, ...others] = problemsOf({ 'tsconfig.json': { ...tsconfig(), extends: './other.json' } })
    expect(others).toEqual([])
    expect(problem).toEqual({
      file: 'tsconfig.json',
      key: 'extends',
      message: 'tsconfig.json: extends is "./other.json", and repo.config.ts says ./tsconfig.paths.json.',
    })
    const [ofPaths] = problemsOf({
      'tsconfig.paths.json': { compilerOptions: { paths: { '@fix/b': ['./x.ts'] } } },
    })
    expect(ofPaths.message).toBe(
      'tsconfig.paths.json: compilerOptions.paths.@fix/b is ["./x.ts"], and repo.config.ts says the entry of a lib, ./<lib>/src/index.ts.'
    )
  })
})

/** The tsconfig.json that writes every name as repo.config.ts does. */
function tsconfig() {
  return {
    extends: './tsconfig.paths.json',
    compilerOptions: { tsBuildInfoFile: '.cache/tsc/tsbuildinfo' },
    exclude: ['**/dist/', '**/.dist/'],
  }
}
