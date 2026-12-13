import { Workspace } from '../Workspace'
import { afterAll } from 'vitest'
import { beforeAll } from 'vitest'
import { createFixtureRepo } from '../internal/createFixtureRepo'
import { createTestWorkspace } from '../internal/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import fs from 'fs-extra'
import { getWorkspaces } from '../getWorkspaces'
import { it } from 'vitest'
import upath from 'upath'

const app = (devkit: unknown) => {
  return createTestWorkspace('@fix/app', 'apps/app', { devkit })
}
const lib = (devkit: unknown) => {
  return createTestWorkspace('@fix/lib', 'libs/lib', { devkit })
}
const string = new Workspace({ path: '/repo/libs/string', root: '/repo', packageJson: { name: '@fix/string' } })

describe(Workspace.name, () => {
  let fixture: ReturnType<typeof createFixtureRepo>

  beforeAll(() => {
    fixture = createFixtureRepo()
  })
  afterAll(() => {
    return fixture.cleanup()
  })

  describe('constructor', () => {
    it('should take the path, the repo root and the package.json, and read no file', () => {
      const packageJson = { name: '@fix/string', private: true }
      const ws = new Workspace({ path: '/repo/libs/string', root: '/repo', packageJson })
      expect(ws.name).toBe('@fix/string')
      expect(ws.path).toBe('libs/string')
      expect(ws.origin).toBe('libs')
      expect(ws.root).toBe('/repo')
      expect(ws.packageJson).toBe(packageJson)
    })

    it('should take a path from the repo root, and paths with backslashes or a slash at the end', () => {
      const ws = new Workspace({ path: 'apps\\devkit\\', root: '\\repo\\', packageJson: { name: 'devkit' } })
      expect(ws.path).toBe('apps/devkit')
      expect(ws.origin).toBe('apps')
      expect(ws.root).toBe('/repo')
    })

    it('should throw for a package.json without a name, which is no workspace', () => {
      expect(() => {
        return new Workspace({ path: '/repo/libs/x', root: '/repo', packageJson: {} })
      }).toThrow('libs/x/package.json has no name, so the folder is no workspace.')
    })
  })

  describe(Workspace.read, () => {
    it('should resolve a relative directory against the repo root', () => {
      const ws = Workspace.read('libs/b', fixture.root)!
      expect(ws).toBeInstanceOf(Workspace)
      expect(ws.name).toBe('@fix/b')
      expect(ws.path).toBe('libs/b')
      expect(ws.origin).toBe('libs')
      expect(ws.root).toBe(fixture.root)
      expect(ws.packageJson).toEqual({ name: '@fix/b' })
    })

    it('should accept an absolute directory', () => {
      const ws = Workspace.read(upath.join(fixture.root, 'apps/app'), fixture.root)!
      expect(ws.name).toBe('app')
      expect(ws.path).toBe('apps/app')
      expect(ws.origin).toBe('apps')
    })

    it('should give no workspace, and not throw, for a folder whose package.json has no name', () => {
      fs.outputJsonSync(upath.join(fixture.root, 'libs/nameless/package.json'), {})
      try {
        expect(Workspace.read('libs/nameless', fixture.root)).toBeUndefined()
      } finally {
        fs.removeSync(upath.join(fixture.root, 'libs/nameless'))
      }
    })

    it('should default to the repo that contains the current working directory', () => {
      expect(Workspace.read('libs/monorepo')!.name).toBe('@bemoje/monorepo')
    })
  })

  describe('kind', () => {
    it('should tell a lib, in libs/, from an app, in apps/', () => {
      expect(createTestWorkspace('@fix/a', 'libs/a').kind).toBe('lib')
      expect(createTestWorkspace('app', 'apps/app').kind).toBe('app')
    })

    it('should give no kind to a workspace in another folder, or not directly in libs/ or apps/', () => {
      expect(createTestWorkspace('scripts', 'scripts').kind).toBeUndefined()
      expect(createTestWorkspace('pkg', 'packages/pkg').kind).toBeUndefined()
      expect(createTestWorkspace('inner', 'libs/a/inner').kind).toBeUndefined()
    })

    it('should go by the path from the repo root, not by the name of the folder the workspace is in', () => {
      // A workspace in the repo root has the name of the root's own folder as its origin, whatever that is named
      const inRootNamedLibs = new Workspace({
        path: '/libs/scripts',
        root: '/libs',
        packageJson: { name: 'scripts' },
      })
      expect(inRootNamedLibs.origin).toBe('libs')
      expect(inRootNamedLibs.kind).toBeUndefined()
    })

    // The kit still takes a workspace of no kind (the fixtures of the tests above), but this repo has none
    it('should find the libs and the apps of this repo, and nothing else', () => {
      const kinds = new Set(
        getWorkspaces().map((ws) => {
          return `${ws.path.split('/')[0]} ${ws.kind}`
        })
      )
      expect([...kinds].sort()).toEqual(['apps app', 'libs lib'])
    })
  })

  describe('isPrivate', () => {
    it('should be true only for a package.json that says it is private', () => {
      expect(createTestWorkspace('@fix/a', 'libs/a', { private: true }).isPrivate).toBe(true)
      expect(createTestWorkspace('@fix/a', 'libs/a', { private: false }).isPrivate).toBe(false)
      expect(createTestWorkspace('@fix/a', 'libs/a').isPrivate).toBe(false)
    })
  })

  describe('the paths of its folders and files', () => {
    it('should give each as a path from the repo root, with forward slashes', () => {
      expect(string.srcDir).toBe('libs/string/src')
      expect(string.examplesDir).toBe('libs/string/examples')
      expect(string.packageJsonPath).toBe('libs/string/package.json')
      expect(string.buildDir).toBe('libs/string/dist')
      expect(string.entryPoint).toBe('libs/string/src/index.ts')
    })

    it('should make a path from the repo root absolute', () => {
      expect(string.absolute(string.srcDir)).toBe('/repo/libs/string/src')
    })

    it('should give the folder of its finished build in .dist of the repo root, at the path of the workspace', () => {
      expect(string.distDir).toBe('.dist/libs/string')
      expect(createTestWorkspace('devkit', 'apps/devkit').distDir).toBe('.dist/apps/devkit')
    })

    it('should make the entry point src/main.ts of an app and src/index.ts of a lib or of a workspace of no kind', () => {
      expect(createTestWorkspace('app', 'apps/app').entryPoint).toBe('apps/app/src/main.ts')
      expect(createTestWorkspace('@fix/a', 'libs/a').entryPoint).toBe('libs/a/src/index.ts')
      expect(createTestWorkspace('scripts', 'scripts').entryPoint).toBe('scripts/src/index.ts')
    })
  })

  describe('devkitSettings', () => {
    const problem = (key: string, text: string) => {
      return {
        file: 'apps/app/package.json',
        key,
        message: `apps/app/package.json (@fix/app): ${text}`,
      }
    }

    it('should read the settings of devkit, with no problem', () => {
      const devkit = {
        platform: 'node',
        build: { bundleDependencies: true, external: ['a'], optionalImport: [], copy: [] },
      }
      expect(app(devkit).devkitSettings).toEqual({ settings: devkit, problems: [] })
      expect(createTestWorkspace('@fix/app', 'apps/app').devkitSettings).toEqual({ settings: {}, problems: [] })
    })

    it('should leave out a key it does not know, as unknown to this version of devkit, and keep the rest', () => {
      expect(app({ biuld: {}, platform: 'neutral' }).devkitSettings).toEqual({
        settings: { platform: 'neutral' },
        problems: [
          problem(
            'devkit.biuld',
            'devkit.biuld is unknown to this version of devkit, which leaves it out. It knows: build, platform.'
          ),
        ],
      })
      expect(app({ build: { extrnal: ['a'], copy: ['c.json'] } }).devkitSettings).toEqual({
        settings: { build: { copy: ['c.json'] } },
        problems: [
          problem(
            'devkit.build.extrnal',
            'devkit.build.extrnal is unknown to this version of devkit, which leaves it out. It knows: bundleDependencies, external, optionalImport, copy.'
          ),
        ],
      })
    })

    it('should leave out a value of the wrong form, as if it were not there, and say what it has to be', () => {
      expect(app('yes').devkitSettings).toEqual({
        settings: {},
        problems: [problem('devkit', 'devkit has to be an object.')],
      })
      expect(app({ build: [] }).devkitSettings.problems).toEqual([
        problem('devkit.build', 'devkit.build has to be an object.'),
      ])
      expect(
        app({
          platform: 'browser',
          build: { bundleDependencies: 'yes', external: 'a', copy: ['a', 1], optionalImport: ['b'] },
        }).devkitSettings
      ).toEqual({
        settings: { build: { optionalImport: ['b'] } },
        problems: [
          problem(
            'devkit.platform',
            'devkit.platform is "browser", which is not a platform. It knows: node, neutral.'
          ),
          problem('devkit.build.bundleDependencies', 'devkit.build.bundleDependencies has to be true or false.'),
          problem('devkit.build.external', 'devkit.build.external has to be a list of strings.'),
          problem('devkit.build.copy', 'devkit.build.copy has to be a list of strings.'),
        ],
      })
      expect(app({ platform: null }).devkitSettings.problems).toEqual([
        problem('devkit.platform', 'devkit.platform is null, which is not a platform. It knows: node, neutral.'),
      ])
    })
  })

  describe('platform', () => {
    it('should read the platform a lib declares in the devkit field of its package.json', () => {
      expect(lib({ platform: 'node' }).platform).toEqual({ platform: 'node', problems: [] })
      expect(lib({ platform: 'neutral' }).platform).toEqual({ platform: 'neutral', problems: [] })
    })

    it('should be undefined when the lib declares none', () => {
      expect(createTestWorkspace('@fix/lib', 'libs/lib').platform.platform).toBeUndefined()
      expect(lib({}).platform.platform).toBeUndefined()
      expect(lib({ build: {} }).platform.platform).toBeUndefined()
    })

    it('should not throw for any other value: undefined, with the problem that names the workspace, the value and the platforms', () => {
      expect(lib({ platform: 'browser' }).platform).toEqual({
        platform: undefined,
        problems: [
          {
            file: 'libs/lib/package.json',
            key: 'devkit.platform',
            message:
              'libs/lib/package.json (@fix/lib): devkit.platform is "browser", which is not a platform. It knows: node, neutral.',
          },
        ],
      })
      expect(
        lib('yes').platform.problems.map((problem) => {
          return problem.key
        })
      ).toEqual(['devkit'])
    })

    it('should leave the problems of the other settings to their readers', () => {
      expect(lib({ platform: 'node', biuld: {}, build: { copy: 1 } }).platform).toEqual({
        platform: 'node',
        problems: [],
      })
    })
  })

  describe('buildOptions', () => {
    const none = { bundleDependencies: false, external: [], optionalImport: [], copy: [] }

    it('should read the build options of an app from the devkit field of its package.json', () => {
      const build = {
        bundleDependencies: true,
        external: ['typescript'],
        optionalImport: ['tsup'],
        copy: ['schema.json'],
      }
      expect(app({ build }).buildOptions).toEqual({ options: build, problems: [] })
    })

    it('should give the defaults for what is not set', () => {
      expect(createTestWorkspace('@fix/app', 'apps/app').buildOptions).toEqual({ options: none, problems: [] })
      expect(app({}).buildOptions.options).toEqual(none)
      expect(app({ build: { copy: ['a.json'] } }).buildOptions.options).toEqual({ ...none, copy: ['a.json'] })
    })

    it('should take the platform a workspace declares in the same field (platform reads it)', () => {
      expect(app({ platform: 'node' }).buildOptions).toEqual({ options: none, problems: [] })
    })

    it('should not throw for a key it does not know: it leaves it out, with the problem that names the workspace and the key', () => {
      expect(app({ build: { extrnal: ['a'], copy: ['a.json'] } }).buildOptions).toEqual({
        options: { ...none, copy: ['a.json'] },
        problems: [
          {
            file: 'apps/app/package.json',
            key: 'devkit.build.extrnal',
            message:
              'apps/app/package.json (@fix/app): devkit.build.extrnal is unknown to this version of devkit, which leaves it out. It knows: bundleDependencies, external, optionalImport, copy.',
          },
        ],
      })
    })

    it('should not throw for a value of the wrong type: the default, with the problem that names the workspace and the key', () => {
      const messagesOf = (devkit: unknown) => {
        const { options, problems } = app(devkit).buildOptions
        expect(options).toEqual(none)
        return problems.map((problem) => {
          return problem.message
        })
      }
      expect(messagesOf('yes')).toEqual(['apps/app/package.json (@fix/app): devkit has to be an object.'])
      expect(messagesOf({ build: [] })).toEqual([
        'apps/app/package.json (@fix/app): devkit.build has to be an object.',
      ])
      expect(messagesOf({ build: { bundleDependencies: 'yes', external: 'typescript', copy: ['a', 1] } })).toEqual(
        [
          'apps/app/package.json (@fix/app): devkit.build.bundleDependencies has to be true or false.',
          'apps/app/package.json (@fix/app): devkit.build.external has to be a list of strings.',
          'apps/app/package.json (@fix/app): devkit.build.copy has to be a list of strings.',
        ]
      )
    })

    it('should leave the problems of the other settings to their readers', () => {
      expect(app({ platform: 'browser', biuld: {} }).buildOptions).toEqual({ options: none, problems: [] })
    })
  })

  describe(Workspace.prototype.files, () => {
    it('should list all TypeScript files in src as sorted paths from the repo root', () => {
      expect(Workspace.read('libs/a', fixture.root)!.files()).toEqual([
        'libs/a/src/index.ts',
        'libs/a/src/nested/self.ts',
        'libs/a/src/one.test.ts',
        'libs/a/src/one.ts',
        'libs/a/src/thing.example.ts',
        'libs/a/src/two.ts',
      ])
    })

    it('should not list files outside src', () => {
      const files = Workspace.read('libs/b', fixture.root)!.files()
      expect(files.length).toBeGreaterThan(0)
      expect(
        files.every((filepath) => {
          return filepath.startsWith('libs/b/src/')
        })
      ).toBe(true)
    })

    it('should read the disk at each call, so that a file added since is listed', () => {
      const ws = Workspace.read('libs/b', fixture.root)!
      const before = ws.files()
      const added = 'libs/b/src/added.ts'
      fs.outputFileSync(ws.absolute(added), 'export const added = 1\n')
      try {
        expect(ws.files()).toEqual([...before, added].sort())
      } finally {
        fs.removeSync(ws.absolute(added))
      }
    })

    it('should leave out what is in node_modules or hidden, and what is not TypeScript', () => {
      const ws = Workspace.read('libs/b', fixture.root)!
      const before = ws.files()
      const left = ['node_modules/x/index.ts', '.cache/y.ts', '.hidden.ts', 'notes.md']
      for (const file of left) {
        fs.outputFileSync(ws.absolute(upath.join(ws.srcDir, file)), '')
      }
      try {
        expect(ws.files()).toEqual(before)
      } finally {
        for (const file of left) {
          fs.removeSync(ws.absolute(upath.join(ws.srcDir, file.split('/')[0])))
        }
      }
    })

    it('should give none for a workspace without a src folder', () => {
      expect(createTestWorkspace('@fix/none', 'libs/none').files()).toEqual([])
    })
  })

  describe(Workspace.prototype.sourceFiles, () => {
    it('should leave out test files and example files', () => {
      expect(Workspace.read('libs/a', fixture.root)!.sourceFiles()).toEqual([
        'libs/a/src/index.ts',
        'libs/a/src/nested/self.ts',
        'libs/a/src/one.ts',
        'libs/a/src/two.ts',
      ])
    })
  })
})
