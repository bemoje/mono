import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { parseRepoConfig } from './parseRepoConfig'

describe(parseRepoConfig.name, () => {
  const tool = { files: ['**/*.ts'], ignoredBy: ['.gitignore'], configuredBy: ['eslint'] }
  const vitest = {
    configuredBy: ['vitest'],
    tests: { include: ['**/*.test.ts'], exclude: [] },
    coverage: { include: ['src/**'], exclude: ['**/temp/**'] },
  }
  const config = {
    configFiles: {
      root: { eslint: ['eslint.config.ts'], git: ['.gitignore'], vitest: ['vitest.config.ts'] },
      workspace: { package: ['package.json'] },
    },
    semanticExtnamePrefixes: { d: 'declarations', test: 'tests' },
    tools: {
      eslint: tool,
      prettier: tool,
      knip: { ...tool, configuredBy: ['package', 'repo'] },
      typescript: { projects: ['tsconfig.json'], configuredBy: ['eslint'] },
      vitest,
    },
    devkit: {
      templates: {
        files: { tsup: ['export default {}', ''], packageJson: { name: '{{libraryName}}' } },
        commands: { openFileInIDE: 'idea {{filepath}}' },
      },
    },
  }
  const keysOf = (value: unknown) => parseRepoConfig(value).problems.map(({ key }) => key)

  it('should give a config that is right as it is, with no problem', () => {
    expect(parseRepoConfig(config)).toEqual({ config, problems: [] })
    const { devkit: _, ...withoutDevkit } = config
    expect(parseRepoConfig(withoutDevkit)).toEqual({ config: withoutDevkit, problems: [] })
    expect(parseRepoConfig({ ...config, devkit: {} }).config.devkit).toEqual({})
    expect(parseRepoConfig({ ...config, devkit: { templates: {} } }).config.devkit).toEqual({ templates: {} })
  })

  it('should take nothing of a file without a default export, with one problem', () => {
    expect(parseRepoConfig(undefined, 'repo.config.ts')).toEqual({
      config: parseRepoConfig({}).config,
      problems: [
        {
          file: 'repo.config.ts',
          key: 'default',
          message:
            'repo.config.ts: it has no default export (export default defineRepoConfig({ ... })). devkit takes none of it.',
        },
      ],
    })
  })

  it('should leave out a key it does not know, with a problem that says what it knows', () => {
    const { config: parsed, problems } = parseRepoConfig({
      ...config,
      ignoreFiles: { git: '.gitignore' },
      tools: { ...config.tools, oxlint: {} },
    })
    expect(parsed).toEqual(config)
    expect(problems).toEqual([
      {
        file: 'repo.config.ts',
        key: 'default export.ignoreFiles',
        message:
          'repo.config.ts: default export.ignoreFiles is unknown to this version of devkit, which leaves it out. It knows: configFiles, semanticExtnamePrefixes, tools, devkit.',
      },
      {
        file: 'repo.config.ts',
        key: 'tools.oxlint',
        message:
          'repo.config.ts: tools.oxlint is unknown to this version of devkit, which leaves it out. It knows: eslint, prettier, knip, typescript, vitest.',
      },
    ])
  })

  it('should take a part that is missing or of the wrong form as empty, each with a problem', () => {
    const { config: parsed, problems } = parseRepoConfig({})
    expect(parsed).toEqual({
      configFiles: { root: {}, workspace: {} },
      semanticExtnamePrefixes: {},
      tools: {
        eslint: { files: [], ignoredBy: [], configuredBy: [] },
        prettier: { files: [], ignoredBy: [], configuredBy: [] },
        knip: { files: [], ignoredBy: [], configuredBy: [] },
        typescript: { projects: [], configuredBy: [] },
        vitest: {
          configuredBy: [],
          tests: { include: [], exclude: [] },
          coverage: { include: [], exclude: [] },
        },
      },
    })
    expect(problems.map(({ key }) => key)).toContain('tools.vitest.coverage.exclude')
    expect(problems[0].message).toBe('repo.config.ts: configFiles has to be an object. devkit takes it as empty.')
    expect(keysOf([])).toContain('default export')
    expect(keysOf({ ...config, tools: { ...config.tools, eslint: { ...tool, files: '**/*.ts' } } })).toEqual([
      'tools.eslint.files',
    ])
    expect(keysOf({ ...config, tools: { ...config.tools, eslint: { ...tool, dependsOn: ['libs/**'] } } })).toEqual(
      ['tools.eslint.dependsOn']
    )
  })

  it('should leave out a config file that is not a list of names, and a prefix that has no description', () => {
    const { config: parsed, problems } = parseRepoConfig({
      ...config,
      configFiles: {
        ...config.configFiles,
        root: { ...config.configFiles.root, yarn: '.yarnrc.yml', none: undefined },
      },
      semanticExtnamePrefixes: { ...config.semanticExtnamePrefixes, temp: 1, examplez: 'x' },
    })
    expect(parsed.configFiles.root).toEqual({ ...config.configFiles.root, yarn: [] })
    expect(parsed.semanticExtnamePrefixes).toEqual(config.semanticExtnamePrefixes)
    expect(problems.map(({ message }) => message)).toEqual([
      'repo.config.ts: configFiles.root.yarn has to be a list of strings. devkit takes it as empty.',
      'repo.config.ts: semanticExtnamePrefixes.examplez is unknown to this version of devkit, which leaves it out. It knows: d, test, spec, example, benchmark, config, temp.',
      'repo.config.ts: semanticExtnamePrefixes.temp has to be a string. devkit leaves it out.',
    ])
  })

  it('should leave out an ignore file that is no config file of the root, and a key that is no key of configFiles', () => {
    const { config: parsed, problems } = parseRepoConfig({
      ...config,
      tools: {
        ...config.tools,
        prettier: { ...tool, ignoredBy: ['.gitignore', '.prettierignore', 'package.json'] },
        typescript: { projects: [], configuredBy: ['eslint', 'nowhere'] },
      },
    })
    expect(parsed.tools.prettier.ignoredBy).toEqual(['.gitignore'])
    expect(parsed.tools.typescript.configuredBy).toEqual(['eslint'])
    expect(problems.map(({ message }) => message)).toEqual([
      'repo.config.ts: tools.prettier.ignoredBy names ".prettierignore", which is no config file of the root (configFiles.root), so it is left out.',
      'repo.config.ts: tools.prettier.ignoredBy names "package.json", which is no config file of the root (configFiles.root), so it is left out.',
      'repo.config.ts: tools.typescript.configuredBy names "nowhere", which is no key of configFiles, so it is left out.',
    ])
  })

  it('should leave out a template of devkit that it does not know or that is of the wrong form, so that devkit takes its built-in one', () => {
    const { config: parsed, problems } = parseRepoConfig({
      ...config,
      devkit: {
        templates: {
          files: { tsup: 'export default {}', packageJson: [], readmeMd: ['# {{libraryName}}'], eslintConfig: [] },
          commands: { openFileInIDE: ['code'] },
        },
      },
    })
    expect(parsed.devkit).toEqual({ templates: { files: { readmeMd: ['# {{libraryName}}'] }, commands: {} } })
    expect(problems.map(({ message }) => message)).toEqual([
      'repo.config.ts: devkit.templates.files.eslintConfig is unknown to this version of devkit, which leaves it out. It knows: packageJson, tsup, readmeMd, tsconfigJson, indexTs.',
      'repo.config.ts: devkit.templates.files.tsup has to be a list of strings, its lines. devkit takes the built-in one.',
      'repo.config.ts: devkit.templates.files.packageJson has to be an object. devkit takes the built-in one.',
      'repo.config.ts: devkit.templates.commands.openFileInIDE has to be a string. devkit takes the built-in one.',
    ])
    expect(keysOf({ ...config, devkit: { templates: 'none' } })).toEqual(['devkit.templates'])
  })
})
