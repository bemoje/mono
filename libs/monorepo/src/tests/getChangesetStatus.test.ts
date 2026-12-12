import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getChangesetStatus } from '../getChangesetStatus'
import { it } from 'vitest'
import os from 'node:os'
import { runProgramSync } from '@bemoje/run/runProgramSync'
import upath from 'upath'

// A repo with two published libs, b depending on a, a private lib, an app that carries lib a in its bundle, and a
// workspace that is neither a lib nor an app
const FILES: Record<string, string | object> = {
  'package.json': {
    name: 'root',
    workspaces: ['libs/*', 'apps/*', 'scripts'],
    devDependencies: { tool: '^1.0.0', alpha: '^1.0.0', zeta: '^1.0.0' },
  },
  '.changeset/README.md': 'Not a changeset.\n',
  'tools/build.ts': 'export const build = 1\n',
  'libs/a/package.json': {
    name: '@fix/a',
    version: '1.0.0',
    keywords: ['a'],
    dependencies: { ext: '^1.0.0' },
  },
  'libs/a/README.md': '# a\n',
  'libs/a/src/a.ts': 'export const a = 1\n',
  'libs/b/package.json': { name: '@fix/b', version: '1.0.0', dependencies: { '@fix/a': 'workspace:^' } },
  'libs/b/src/b.ts': "import { a } from '@fix/a'\nexport const b = a\n",
  'libs/private/package.json': { name: '@fix/private', version: '1.0.0', private: true },
  'libs/private/src/p.ts': 'export const p = 1\n',
  'scripts/package.json': { name: 'scripts', version: '1.0.0' },
  'scripts/src/s.ts': 'export const s = 1\n',
  'apps/app/package.json': {
    name: 'app',
    version: '1.0.0',
    devkit: { build: { copy: ['schema.json'] } },
    devDependencies: { '@fix/a': 'workspace:^' },
  },
  'apps/app/schema.json': '{}\n',
  'apps/app/src/main.ts': "import { a } from '@fix/a'\nconsole.log(a)\n",
}

/** A throwaway git repo with FILES committed, and what is asked of it */
function createRepo() {
  const root = upath.normalize(fs.realpathSync(fs.mkdtempSync(upath.join(os.tmpdir(), 'changeset-status-'))))
  const git = (...args: string[]) => {
    return runProgramSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', ...args], {
      cwd: root,
    }).stdout
  }
  const write = (file: string, content: string | object) => {
    return typeof content === 'string'
      ? fs.outputFileSync(upath.join(root, file), content)
      : fs.outputJsonSync(upath.join(root, file), content, { spaces: 2 })
  }
  const update = (file: string, change: (json: Record<string, unknown>) => void) => {
    const json = fs.readJsonSync(upath.join(root, file))
    change(json)
    write(file, json)
  }
  const commit = (message = 'commit') => {
    git('add', '--all')
    git('commit', '-q', '-m', message)
  }
  for (const [file, content] of Object.entries(FILES)) {
    write(file, content)
  }
  git('init', '-q')
  commit('release')
  const status = (sharedBuildFiles: string[] = ['tools/build.ts']) => {
    return getChangesetStatus(root, { sharedBuildFiles })
  }
  const row = (name: string) => {
    return status().rows.find((r) => {
      return r.name === name
    })
  }
  return {
    root,
    write,
    update,
    commit,
    status,
    row,
    cleanup: () => {
      return fs.removeSync(root)
    },
  }
}

describe(getChangesetStatus.name, { timeout: 60_000 }, () => {
  it('should list nothing when nothing changed since the release, and count the published workspaces', () => {
    const repo = createRepo()
    try {
      expect(repo.status()).toEqual({ rows: [], unchanged: 3, problems: [] })
      // Published is a lib or an app that is not private: a change elsewhere counts for nothing
      repo.write('libs/private/src/p.ts', 'export const p = 2\n')
      repo.write('scripts/src/s.ts', 'export const s = 2\n')
      repo.commit()
      expect(repo.status()).toEqual({ rows: [], unchanged: 3, problems: [] })
    } finally {
      repo.cleanup()
    }
  })

  it('NEEDS A CHANGESET: a lib whose src changed, and an app that carries it, but not a lib that depends on it', () => {
    const repo = createRepo()
    try {
      repo.write('libs/a/src/a.ts', 'export const a = 2\n')
      repo.write('libs/a/src/new.ts', 'export const n = 1\n')
      repo.commit()
      const { rows } = repo.status()
      expect(
        rows.map((r) => {
          return [r.name, r.verdict, r.bundleOnly]
        })
      ).toEqual([
        ['@fix/a', 'NEEDS A CHANGESET', false],
        ['app', 'NEEDS A CHANGESET', true],
      ])
      expect(rows[0].unreleased.ownSrc).toEqual(['libs/a/src/a.ts', 'libs/a/src/new.ts'])
      expect(rows[1].unreleased.bundled).toEqual([{ lib: 'libs/a', files: 2, dependencies: false }])
    } finally {
      repo.cleanup()
    }
  })

  it('should count a new file that git does not track yet', () => {
    const repo = createRepo()
    try {
      repo.write('libs/a/src/untracked.ts', 'export const u = 1\n')
      expect(repo.row('@fix/a')?.unreleased.ownSrc).toEqual(['libs/a/src/untracked.ts'])
    } finally {
      repo.cleanup()
    }
  })

  it('should not count a file that no build publishes: tests, example files, benchmarks', () => {
    const repo = createRepo()
    try {
      repo.write('libs/a/src/a.test.ts', 'test\n')
      repo.write('libs/a/src/a.example.ts', 'example\n')
      repo.write('libs/a/src/a.benchmark.ts', 'benchmark\n')
      repo.write('libs/a/CHANGELOG.md', '# a\n')
      repo.commit()
      expect(repo.status().rows).toEqual([])
    } finally {
      repo.cleanup()
    }
  })

  it('should count the files the build reads, the published fields of package.json and the build settings of devkit', () => {
    const repo = createRepo()
    try {
      repo.write('libs/a/README.md', '# a, changed\n')
      repo.write('apps/app/schema.json', '{ "changed": true }\n')
      repo.update('libs/a/package.json', (json) => {
        json.keywords = ['a', 'b']
        json.publishConfig = { access: 'public' }
        json.devDependencies = { tsup: '^8.0.0' }
      })
      repo.update('libs/b/package.json', (json) => {
        // A script is not built: it counts for nothing. An empty list is the same as none.
        json.scripts = { build: 'build' }
        json.keywords = []
        json.description = 'B.'
      })
      repo.update('apps/app/package.json', (json) => {
        json.devkit = { build: { copy: ['schema.json'], bundleDependencies: true } }
      })
      repo.commit()
      expect(repo.row('@fix/a')?.unreleased).toMatchObject({
        ownFiles: ['README.md'],
        packageFields: ['keywords'],
      })
      expect(repo.row('@fix/b')?.unreleased.packageFields).toEqual(['description'])
      expect(
        repo.status().rows.map((r) => {
          return r.name
        })
      ).toEqual(['@fix/a', '@fix/b', 'app'])
      expect(repo.row('app')?.unreleased).toMatchObject({
        ownFiles: ['schema.json'],
        packageFields: ['devkit.build'],
        bundled: [],
      })
    } finally {
      repo.cleanup()
    }
  })

  it('should count a change of the dependencies of a lib that an app carries', () => {
    const repo = createRepo()
    try {
      repo.update('libs/a/package.json', (json) => {
        json.dependencies = { ext: '^2.0.0' }
      })
      repo.commit()
      expect(repo.row('app')?.unreleased.bundled).toEqual([{ lib: 'libs/a', files: 0, dependencies: true }])
    } finally {
      repo.cleanup()
    }
  })

  it('should count dependencies that a carried lib gets or loses as a change', () => {
    const repo = createRepo()
    try {
      repo.update('libs/a/package.json', (json) => {
        delete json.dependencies
      })
      expect(repo.row('app')?.unreleased.bundled).toEqual([{ lib: 'libs/a', files: 0, dependencies: true }])
      repo.update('apps/app/package.json', (json) => {
        json.version = '1.0.1'
      })
      repo.commit('release without dependencies')
      repo.update('libs/a/package.json', (json) => {
        json.dependencies = { ext: '^1.0.0' }
      })
      repo.commit()
      expect(repo.row('app')?.unreleased.bundled).toEqual([{ lib: 'libs/a', files: 0, dependencies: true }])
    } finally {
      repo.cleanup()
    }
  })

  it('should compare a released name by the scope it was published under', () => {
    const repo = createRepo()
    try {
      repo.update('libs/a/package.json', (json) => {
        json.name = '@other/a'
        json.publishConfig = { scope: '@fix' }
      })
      repo.update('libs/a/package.json', (json) => {
        json.version = '1.0.1'
      })
      repo.commit('release with the scope in publishConfig')
      repo.update('libs/a/package.json', (json) => {
        json.name = '@fix/a'
        delete json.publishConfig
      })
      repo.commit('the name it is published under')
      expect(repo.row('@fix/a')).toBeUndefined()
    } finally {
      repo.cleanup()
    }
  })

  it('ok: changeset: a changeset names it', () => {
    const repo = createRepo()
    try {
      repo.write('libs/a/src/a.ts', 'export const a = 2\n')
      repo.write('.changeset/change.md', "---\n'@fix/a': minor\n'app': patch\n---\n\nChanged.\n")
      repo.commit()
      expect(repo.row('@fix/a')).toMatchObject({
        verdict: 'ok: changeset',
        changesets: [{ file: 'change.md', bump: 'minor' }],
      })
    } finally {
      repo.cleanup()
    }
  })

  it('ok: bumped by hand: its version is not the committed one', () => {
    const repo = createRepo()
    try {
      repo.update('libs/a/package.json', (json) => {
        json.version = '1.1.0'
      })
      expect(repo.row('@fix/a')).toMatchObject({ verdict: 'ok: bumped by hand', bumpedFrom: '1.0.0' })
    } finally {
      repo.cleanup()
    }
  })

  it('DOUBLE BUMP: bumped by hand and still named in a changeset', () => {
    const repo = createRepo()
    try {
      repo.write('.changeset/change.md', "---\n'@fix/a': patch\n---\n\nChanged.\n")
      repo.commit()
      repo.update('libs/a/package.json', (json) => {
        json.version = '1.0.1'
      })
      // Not committed yet, and then committed after the changeset
      expect(repo.row('@fix/a')?.verdict).toBe('DOUBLE BUMP')
      repo.commit('bumped by hand')
      expect(repo.row('@fix/a')).toMatchObject({ verdict: 'DOUBLE BUMP', bumpedAfter: [{ file: 'change.md' }] })
    } finally {
      repo.cleanup()
    }
  })

  it('should order the rows by verdict, then by name', () => {
    const repo = createRepo()
    try {
      repo.write('.changeset/change.md', "---\n'@fix/a': patch\n---\n\nChanged.\n")
      repo.write('libs/b/src/b.ts', 'export const b = 2\n')
      repo.commit()
      repo.update('apps/app/package.json', (json) => {
        json.version = '2.0.0'
      })
      expect(
        repo.status().rows.map((r) => {
          return [r.verdict, r.name]
        })
      ).toEqual([
        ['NEEDS A CHANGESET', '@fix/b'],
        ['ok: bumped by hand', 'app'],
        ['ok: changeset', '@fix/a'],
      ])
    } finally {
      repo.cleanup()
    }
  })

  it('should name what every build reads that changed since the last release: files and fields of the root', () => {
    const repo = createRepo()
    try {
      expect(repo.status().shared).toBeUndefined()
      repo.write('tools/build.ts', 'export const build = 2\n')
      repo.update('package.json', (json) => {
        json.devDependencies = { zeta: '^1.0.0', tool: '^2.0.0', alpha: '^1.0.0' }
        // The node range of the root goes into the published package.json of every lib
        json.engines = { node: '>=26' }
      })
      repo.commit()
      expect(repo.status().shared?.changed).toEqual(['tools/build.ts', 'package.json (devDependencies, engines)'])
      expect(repo.status([]).shared?.changed).toEqual(['package.json (devDependencies, engines)'])
    } finally {
      repo.cleanup()
    }
  })

  it('should not throw for build settings of devkit that it does not know or of the wrong form: it gives them as problems, and goes on without them', () => {
    const repo = createRepo()
    try {
      repo.update('apps/app/package.json', (json) => {
        json.devkit = { build: { cpy: ['schema.json'], copy: 'schema.json' } }
      })
      const { rows, problems } = repo.status()
      expect(
        rows.map((r) => {
          return r.name
        })
      ).toContain('app')
      expect(
        problems.map((problem) => {
          return problem.message
        })
      ).toEqual([
        'apps/app/package.json (app): devkit.build.cpy is unknown to this version of devkit, which leaves it out. It knows: bundleDependencies, external, optionalImport, copy.',
        'apps/app/package.json (app): devkit.build.copy has to be a list of strings.',
      ])
    } finally {
      repo.cleanup()
    }
  })

  it('should name no shared change in a repo without a release, and take a repo without .changeset', () => {
    const repo = createRepo()
    try {
      fs.removeSync(upath.join(repo.root, '.changeset'))
      expect(repo.status().unchanged).toBe(3)
      const fresh = upath.normalize(fs.realpathSync(fs.mkdtempSync(upath.join(os.tmpdir(), 'changeset-fresh-'))))
      try {
        fs.outputJsonSync(upath.join(fresh, 'package.json'), { name: 'root', workspaces: ['libs/*'] })
        fs.outputJsonSync(upath.join(fresh, 'libs/x/package.json'), { name: 'x' })
        fs.outputFileSync(upath.join(fresh, 'libs/x/src/x.ts'), 'export const x = 1\n')
        runProgramSync('git', ['init', '-q'], { cwd: fresh })
        const status = getChangesetStatus(fresh, { sharedBuildFiles: [] })
        expect(status.shared).toBeUndefined()
        expect(status.rows).toMatchObject([{ name: 'x', version: '', verdict: 'NEEDS A CHANGESET' }])
      } finally {
        fs.removeSync(fresh)
      }
    } finally {
      repo.cleanup()
    }
  })

  it('should name no shared change in a repo with no lib or app, whatever else changed a version', () => {
    const repo = createRepo()
    try {
      repo.update('package.json', (json) => {
        json.workspaces = ['tools/*']
        json.version = '2.0.0'
      })
      repo.commit('a version of the root')
      repo.write('tools/build.ts', 'export {}\n')
      expect(repo.status()).toEqual({ rows: [], unchanged: 0, problems: [] })
    } finally {
      repo.cleanup()
    }
  })
})
