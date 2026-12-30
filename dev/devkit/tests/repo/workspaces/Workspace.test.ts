import { Workspace } from '../../../src/repo/workspaces/Workspace'
import { createTestWorkspace } from '../../helpers/createTestWorkspace'
import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'

const app = (devkit: unknown) => {
  return createTestWorkspace('@fix/app', 'apps/app', { devkit })
}
const string = new Workspace({ path: '/repo/libs/string', root: '/repo', packageJson: { name: '@fix/string' } })

describe(Workspace.name, () => {
  describe('constructor', () => {
    it('should throw for a package.json without a name, which is no workspace', () => {
      expect(() => {
        return new Workspace({ path: '/repo/libs/x', root: '/repo', packageJson: {} })
      }).toThrow('libs/x/package.json has no name, so the directory is no workspace.')
    })
  })

  describe('kind', () => {
    it('should tell a lib, in libs/, from an app, in apps/', () => {
      expect(createTestWorkspace('@fix/a', 'libs/a').kind).toBe('lib')
      expect(createTestWorkspace('app', 'apps/app').kind).toBe('app')
    })

    it('should give no kind to a workspace in another directory, or not directly in libs/ or apps/', () => {
      expect(createTestWorkspace('scripts', 'scripts').kind).toBeUndefined()
      expect(createTestWorkspace('pkg', 'packages/pkg').kind).toBeUndefined()
      expect(createTestWorkspace('inner', 'libs/a/inner').kind).toBeUndefined()
    })

    it('should go by the path from the repo root, not by the name of the directory the workspace is in', () => {
      // A workspace in the repo root has the name of the root's own directory as its origin, whatever that is named
      const inRootNamedLibs = new Workspace({
        path: '/libs/scripts',
        root: '/libs',
        packageJson: { name: 'scripts' },
      })
      expect(inRootNamedLibs.origin).toBe('libs')
      expect(inRootNamedLibs.kind).toBeUndefined()
    })

    it('should give a workspace in dev/ the kind dev and no builtKind', () => {
      const devkit = createTestWorkspace('devkit', 'dev/devkit')
      expect(devkit.kind).toBe('dev')
      expect(devkit.builtKind).toBeUndefined()
      expect(createTestWorkspace('@fix/a', 'libs/a').builtKind).toBe('lib')
      expect(createTestWorkspace('app', 'apps/app').builtKind).toBe('app')
    })
  })

  describe('isPrivate', () => {
    it('should be true only for a package.json that says it is private', () => {
      expect(createTestWorkspace('@fix/a', 'libs/a', { private: true }).isPrivate).toBe(true)
      expect(createTestWorkspace('@fix/a', 'libs/a', { private: false }).isPrivate).toBe(false)
      expect(createTestWorkspace('@fix/a', 'libs/a').isPrivate).toBe(false)
    })
  })

  describe('distDir and entryPoint', () => {
    it('should give the directory of its finished build in .dist of the repo root, at the path of the workspace', () => {
      expect(string.distDir).toBe('.dist/libs/string')
      expect(createTestWorkspace('tool', 'apps/tool').distDir).toBe('.dist/apps/tool')
    })

    it('should make the entry point src/main.ts of an app and src/index.ts of a lib or of a workspace of no kind', () => {
      expect(createTestWorkspace('app', 'apps/app').entryPoint).toBe('apps/app/src/main.ts')
      expect(createTestWorkspace('@fix/a', 'libs/a').entryPoint).toBe('libs/a/src/index.ts')
      expect(createTestWorkspace('scripts', 'scripts').entryPoint).toBe('scripts/src/index.ts')
    })

    it('should make the entry point of a dev workspace src/main.ts', () => {
      expect(createTestWorkspace('devkit', 'dev/devkit').entryPoint).toBe('dev/devkit/src/main.ts')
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
        build: { bundleDependencies: true, external: ['a'], optionalImport: [], copy: [], binAliases: ['b'] },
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
            'devkit.build.extrnal is unknown to this version of devkit, which leaves it out. It knows: bundleDependencies, external, optionalImport, copy, binAliases.'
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

  describe('buildOptions', () => {
    const none = { bundleDependencies: false, external: [], optionalImport: [], copy: [], binAliases: [] }

    it('should read the build options of an app from the devkit field of its package.json', () => {
      const build = {
        bundleDependencies: true,
        external: ['typescript'],
        optionalImport: ['tsup'],
        copy: ['schema.json'],
        binAliases: ['sn'],
      }
      expect(app({ build }).buildOptions).toEqual({ options: build, problems: [] })
    })

    it('should leave out an alias of the bin that is no valid name of a bin, with a problem, and keep the rest', () => {
      const invalid = ['', 'a b', 'a/b', '..', '-x', '.x']
      const { options, problems } = app({ build: { binAliases: ['ok', ...invalid, 'a.b_c-2'] } }).buildOptions
      expect(options.binAliases).toEqual(['ok', 'a.b_c-2'])
      expect(
        problems.map(({ key, message }) => {
          return [key, message]
        })
      ).toEqual(
        invalid.map((alias) => {
          return [
            'devkit.build.binAliases',
            `apps/app/package.json (@fix/app): devkit.build.binAliases: "${alias}" is no name of a bin: letters, digits, ".", "_" and "-", a letter or digit first.`,
          ]
        })
      )
    })

    it("should leave out an alias of the bin that is the name of the app's directory, with a problem", () => {
      const { options, problems } = app({ build: { binAliases: ['app', 'sn'] } }).buildOptions
      expect(options.binAliases).toEqual(['sn'])
      expect(problems).toEqual([
        {
          file: 'apps/app/package.json',
          key: 'devkit.build.binAliases',
          message:
            'apps/app/package.json (@fix/app): devkit.build.binAliases: "app" is the name of the app\'s directory, which is its bin already.',
        },
      ])
    })

    it('should leave out a copied file that is not inside the directory of the app, with a problem, and keep the rest', () => {
      const inside = ['x.json', '..x.json', '.x', './a/../b/c.json']
      const outside = ['', '.', 'a/..', '..', '../x.json', './../x.json', 'a/../../x.json', '..\\x.json']
      outside.push(
        '/x.json',
        '\\x.json',
        '\\\\server\\share\\x.json',
        'C:/x.json',
        'c:\\x.json',
        'C:x.json',
        'a/../C:/x'
      )
      const { options, problems } = app({ build: { copy: [...inside, ...outside] } }).buildOptions
      expect(options.copy).toEqual(['x.json', '..x.json', '.x', 'b/c.json'])
      expect(problems).toEqual(
        outside.map((entry) => {
          return {
            file: 'apps/app/package.json',
            key: 'devkit.build.copy',
            message: `apps/app/package.json (@fix/app): devkit.build.copy: "${entry}" is not a relative path to a file inside the app's directory, so the build does not copy it.`,
          }
        })
      )
    })

    it('should leave out a copied file that lands where the build writes, or on the file of an entry before it', () => {
      const kept = ['data/package.json', 'data/x.json', 'app.json']
      const written = ['package.json', './README.md', 'readme.MD', 'app.cjs', 'app.cjs.map', 'App.mjs']
      written.push('.build-record.json', 'package.json/x')
      const twice = ['./data/x.json', 'Data/X.json']
      const { options, problems } = app({ build: { copy: [...kept, ...written, ...twice] } }).buildOptions
      expect(options.copy).toEqual(kept)
      const problem = (entry: string, why: string) => {
        return `apps/app/package.json (@fix/app): devkit.build.copy: "${entry}" ${why}`
      }
      expect(
        problems.map(({ message }) => {
          return message
        })
      ).toEqual([
        ...written.map((entry) => {
          return problem(entry, 'is where the build writes a file of its own, so the build does not copy it.')
        }),
        ...twice.map((entry) => {
          return problem(entry, 'is the same file as an entry before it, so the build does not copy it twice.')
        }),
      ])
    })

    it('should leave out a copied file that no entry of the published files can name', () => {
      const unnamed = ['a*.json', 'a\nb.json', 'a.json ', 'a\r']
      const { options, problems } = app({ build: { copy: ['a b.json', ...unnamed] } }).buildOptions
      expect(options.copy).toEqual(['a b.json'])
      expect(problems).toHaveLength(unnamed.length)
      expect(problems[0].message).toContain('"a*.json" holds a `*`')
    })

    it('should give the defaults for what is not set', () => {
      expect(createTestWorkspace('@fix/app', 'apps/app').buildOptions).toEqual({ options: none, problems: [] })
      expect(app({}).buildOptions.options).toEqual(none)
      expect(app({ build: { copy: ['./a.json'] } }).buildOptions.options).toEqual({ ...none, copy: ['a.json'] })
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
              'apps/app/package.json (@fix/app): devkit.build.extrnal is unknown to this version of devkit, which leaves it out. It knows: bundleDependencies, external, optionalImport, copy, binAliases.',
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
})
