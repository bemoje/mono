import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { parseRepoConfig } from '../parseRepoConfig'

describe(parseRepoConfig.name, () => {
  const tool = { files: ['code', '!ignored'], configuredBy: ['eslint'] }
  const config = {
    tags: {
      ts: '**/*.ts',
      code: { any: ['ts'], what: 'code' },
      test: '**/*.test.ts',
      eslint: 'eslint.config.ts',
      vitest: 'vitest.config.ts',
      package: ['package.json', '<workspace>/package.json'],
    },
    tools: {
      eslint: tool,
      prettier: tool,
      knip: { files: [{ or: ['code', 'package'] }, '!ignored'], configuredBy: ['package'] },
      typescript: { projects: ['tsconfig.json'], configuredBy: ['eslint'] },
      vitest: { configuredBy: ['vitest'], tests: ['test', { and: ['lib', '!private'] }], coverage: ['ts'] },
    },
    programs: {
      editor: { run: 'program', command: 'idea', args: ['--wait'] },
      prettier: { run: 'bin', package: 'prettier' },
      publint: { run: 'package', package: 'publint@0.3' },
      tsup: { run: 'ts', file: 'scripts/tsup.ts' },
    },
    devkit: {
      templates: {
        files: { tsup: ['export default {}', ''], packageJson: { name: '{{libraryName}}' } },
      },
    },
  }
  const keysOf = (value: unknown) => parseRepoConfig(value).problems.map(({ key }) => key)
  const messagesOf = (value: unknown) => parseRepoConfig(value).problems.map(({ message }) => message)

  it('should give a config that is right as it is, with no problem', () => {
    expect(parseRepoConfig(config)).toEqual({ config, problems: [] })
    const { devkit: _, programs: __, ...withoutDevkit } = config
    expect(parseRepoConfig(withoutDevkit)).toEqual({ config: withoutDevkit, problems: [] })
    expect(parseRepoConfig({ ...config, programs: {} }).config.programs).toEqual({})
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
          'repo.config.ts: default export.ignoreFiles is unknown to this version of devkit, which leaves it out. It knows: tags, tools, programs, devkit.',
      },
      {
        file: 'repo.config.ts',
        key: 'tools.oxlint',
        message:
          'repo.config.ts: tools.oxlint is unknown to this version of devkit, which leaves it out. It knows: eslint, prettier, knip, typescript, vitest.',
      },
    ])
  })

  it('should say for each key of an older repo.config.ts what took its place, and go on', () => {
    const { config: parsed, problems } = parseRepoConfig({
      ...config,
      configFiles: { root: {}, workspace: {} },
      semanticExtnamePrefixes: { test: 'tests' },
      tools: { ...config.tools, eslint: { ...tool, ignoredBy: ['.gitignore'] } },
      devkit: { templates: { ...config.devkit.templates, commands: { openFileInIDE: 'idea {{filepath}}' } } },
    })
    expect(parsed).toEqual(config)
    expect(problems.map(({ message }) => message)).toEqual([
      'repo.config.ts: default export.configFiles is replaced by tags: a tag for the config files of each tool (yarn, git, typescript, ...), and a tag config that is any of them. devkit leaves it out.',
      'repo.config.ts: default export.semanticExtnamePrefixes is replaced by tags: a tag for each kind of file (test, example, temp, ...), with what it means in its what. devkit leaves it out.',
      "repo.config.ts: tools.eslint.ignoredBy is replaced by '!ignored' in files: the tag ignored, which devkit provides, is what .gitignore leaves out. devkit leaves it out.",
      'repo.config.ts: devkit.templates.commands is replaced by programs: openFileInIDE is programs.editor, a program and its arguments, given the file last. devkit leaves it out.',
    ])
  })

  it('should take a part that is missing or of the wrong form as empty, each with a problem', () => {
    const { config: parsed, problems } = parseRepoConfig({})
    expect(parsed).toEqual({
      tags: {},
      tools: {
        eslint: { files: [], configuredBy: [] },
        prettier: { files: [], configuredBy: [] },
        knip: { files: [], configuredBy: [] },
        typescript: { projects: [], configuredBy: [] },
        vitest: { configuredBy: [], tests: [], coverage: [] },
      },
    })
    expect(problems.map(({ key }) => key)).toContain('tools.vitest.coverage')
    expect(problems[0].message).toBe('repo.config.ts: tags has to be an object. devkit takes it as empty.')
    expect(keysOf([])).toContain('default export')
    expect(keysOf({ ...config, tools: { ...config.tools, eslint: { ...tool, files: '**/*.ts' } } })).toEqual([
      'tools.eslint.files',
    ])
    expect(keysOf({ ...config, tools: { ...config.tools, eslint: { ...tool, dependsOn: ['libs/**'] } } })).toEqual(
      ['tools.eslint.dependsOn']
    )
    // The vitest globs of an older repo.config.ts
    const old = { include: ['**/*.test.ts'], exclude: [] }
    expect(
      messagesOf({ ...config, tools: { ...config.tools, vitest: { configuredBy: [], tests: old, coverage: [] } } })
    ).toEqual([
      "repo.config.ts: tools.vitest.tests has to be a list of tags to query (a name, '!name', { or: [...] }, { and: [...] }). devkit takes it as empty.",
    ])
  })

  it('should leave out a tag of the name of one devkit provides, and say what is wrong with a definition', () => {
    const { config: parsed, problems } = parseRepoConfig({
      ...config,
      tags: { ...config.tags, ignored: 'x', broken: 1, made: { any: ['nowhere'] } },
    })
    expect(Object.keys(parsed.tags)).toEqual([...Object.keys(config.tags), 'broken', 'made'])
    expect(problems.map(({ message }) => message)).toEqual([
      'repo.config.ts: tags.ignored: devkit provides a tag of that name (what the .gitignore of the root leaves out), so this one is left out.',
      'repo.config.ts: tags.broken: The tag broken files has to be a glob or a list of globs, and is left out.',
      'repo.config.ts: tags.made: The tag made names nowhere in any, which is no tag: it has no path.',
    ])
  })

  it('should leave out of a query and of configuredBy what names no tag or is of no form a query has', () => {
    const { config: parsed, problems } = parseRepoConfig({
      ...config,
      tools: {
        ...config.tools,
        prettier: {
          files: ['code', '!nowhere', { or: ['ts', 'gone'] }, { and: 'ts' }, 3, { xor: [] }],
          configuredBy: [],
        },
        typescript: { projects: [], configuredBy: ['eslint', 'nowhere'] },
      },
    })
    expect(parsed.tools.prettier.files).toEqual(['code', { or: ['ts'] }, { and: [] }])
    expect(parsed.tools.typescript.configuredBy).toEqual(['eslint'])
    expect(problems.map(({ message }) => message)).toEqual([
      'repo.config.ts: tools.prettier.files names "nowhere", which is no tag, so it is left out.',
      'repo.config.ts: tools.prettier.files.or names "gone", which is no tag, so it is left out.',
      "repo.config.ts: tools.prettier.files.and has to be a list of tags to query (a name, '!name', { or: [...] }, { and: [...] }). devkit takes it as empty.",
      "repo.config.ts: tools.prettier.files holds 3, which is no name, '!name', { or: [...] } or { and: [...] }, so it is left out.",
      'repo.config.ts: tools.prettier.files holds {"xor":[]}, which is no name, \'!name\', { or: [...] } or { and: [...] }, so it is left out.',
      'repo.config.ts: tools.typescript.configuredBy names "nowhere", which is no tag, so it is left out.',
    ])
  })
  it('should leave out a template of devkit that it does not know or that is of the wrong form, so that devkit takes its built-in one', () => {
    const { config: parsed, problems } = parseRepoConfig({
      ...config,
      devkit: {
        templates: {
          files: { tsup: 'export default {}', packageJson: [], readmeMd: ['# {{libraryName}}'], eslintConfig: [] },
        },
      },
    })
    expect(parsed.devkit).toEqual({ templates: { files: { readmeMd: ['# {{libraryName}}'] } } })
    expect(problems.map(({ message }) => message)).toEqual([
      'repo.config.ts: devkit.templates.files.eslintConfig is unknown to this version of devkit, which leaves it out. It knows: packageJson, tsup, readmeMd, tsconfigJson, indexTs.',
      'repo.config.ts: devkit.templates.files.tsup has to be a list of strings, its lines. devkit takes the built-in one.',
      'repo.config.ts: devkit.templates.files.packageJson has to be an object. devkit takes the built-in one.',
    ])
    expect(keysOf({ ...config, devkit: { templates: 'none' } })).toEqual(['devkit.templates'])
  })

  it('should leave out a program that devkit does not start, or of no form its launcher takes, so that it is started the built-in way', () => {
    const { config: parsed, problems } = parseRepoConfig({
      ...config,
      programs: {
        editor: { run: 'program', command: 'idea', wait: true },
        git: { run: 'program' },
        npm: { run: 'shell', command: 'npm' },
        prettier: 'bin',
        tsup: { run: 'ts' },
        attw: { run: 'package', package: '' },
        publint: { run: 'package', args: '--strict' },
        changeset: [],
      },
    })
    expect(parsed.programs).toEqual({ editor: { run: 'program', command: 'idea' } })
    expect(problems.map(({ message }) => message)).toEqual([
      'repo.config.ts: programs.git is unknown to this version of devkit, which leaves it out. It knows: npm, prettier, tsup, changeset, publint, attw, editor.',
      'repo.config.ts: programs.editor.wait is unknown to this version of devkit, which leaves it out. It knows: run, command, args.',
      'repo.config.ts: programs.npm has to be an object whose run is one of program, bin, package, ts. devkit starts it the built-in way.',
      'repo.config.ts: programs.prettier has to be an object whose run is one of program, bin, package, ts. devkit starts it the built-in way.',
      'repo.config.ts: programs.tsup.file has to be there: the TypeScript file to run, a path from the root. devkit starts it the built-in way.',
      'repo.config.ts: programs.attw.package has to be a string that is not empty. devkit starts it the built-in way.',
      'repo.config.ts: programs.publint.args has to be a list of strings. devkit starts it the built-in way.',
      'repo.config.ts: programs.changeset has to be an object whose run is one of program, bin, package, ts. devkit starts it the built-in way.',
    ])
    expect(keysOf({ ...config, programs: [] })).toEqual(['programs'])
  })
})
