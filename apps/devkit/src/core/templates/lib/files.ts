import { JsonFileTemplateStrategy } from '@bemoje/template'
import { Template } from '@bemoje/template'
import { TextFileTemplateStrategy } from '@bemoje/template'
import { Type } from '@sinclair/typebox'
import fs from 'fs-extra'
import { getRootPackageJsonPath } from '@bemoje/monorepo/getRootPackageJsonPath'
import { tsconfigBaseJsonBasename } from '../../constants/paths'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _repoRootPkg: any
function getRepoRootPkg() {
  if (!_repoRootPkg) {
    try {
      _repoRootPkg = fs.readJsonSync(getRootPackageJsonPath())
    } catch {
      // Outside a repo there is no root package.json (`npx @bemoje/devkit --help`)
      _repoRootPkg = {}
    }
  }
  return _repoRootPkg
}

/** The content of each file template: what a new lib's file holds, with `{{variables}}` for what differs per lib. */
export type FileTemplateContents = {
  packageJson: Record<string, unknown>
  tsup: string[]
  readmeMd: string[]
  tsconfigJson: Record<string, unknown>
  indexTs: string[]
}

// What devkit.config.json starts out with. A new lib is private: nothing builds or publishes it until "private" is
// taken out of its package.json, and then it is published under the name it has.
const BUILT_IN: FileTemplateContents = {
  packageJson: {
    name: '{{libraryName}}',
    version: '0.0.1',
    description: '',
    keywords: [],
    packageManager: getRepoRootPkg().packageManager,
    type: 'module',
    private: true,
    module: 'src/index.ts',
    sideEffects: false,
    publishConfig: { access: 'public' },
    scripts: {
      build: "node --import tsx  '../../scripts/build-lib-bundle.ts'",
      npmPublish: 'sh ../../scripts/npmPublish.sh',
    },
    dependencies: {},
    devDependencies: { tsup: '^8.5.1' },
    exports: { '.': './src/index.ts' },
  },
  tsup: [
    `import { defineConfig } from 'tsup'`,
    ``,
    `export default defineConfig({`,
    `  entry: ['src/index.ts'],`,
    `  splitting: false,`,
    `  bundle: true,`,
    `  skipNodeModulesBundle: true,`,
    `  platform: 'node',`,
    `  treeshake: 'recommended',`,
    `  shims: true,`,
    `  cjsInterop: true,`,
    `  tsconfig: 'tsconfig.json',`,
    `  target: 'esnext',`,
    `  noExternal: [`,
    `    'type-fest',`,
    `    '@types/*',`,
    `    ...Object.entries((await import('./package.json')).devDependencies)`,
    `      .filter(([, range]) => range.startsWith('workspace:'))`,
    `      .map(([dep]) => dep),`,
    `  ],`,
    `  format: ['esm', 'cjs'],`,
    `  dts: 'src/index.ts',`,
    `  dtsResolve: true,`,
    `  outDir: 'dist/lib',`,
    `  removeNodeProtocol: false,`,
    `})`,
    ``,
  ],
  readmeMd: ['# {{libraryName}}', ''],
  tsconfigJson: { extends: `../../${tsconfigBaseJsonBasename}` },
  indexTs: [''],
}

/**
 * The templates of the files of a new lib. With no content they are the built-in ones, which is what the config file
 * (devkit.config.json) starts out with. Given the content of the config file, they are what was changed there.
 *
 * @throws {Error} If a content leaves out a variable of its template.
 */
export function createFileTemplates(contents: Partial<FileTemplateContents> = {}) {
  const { packageJson, tsup, readmeMd, tsconfigJson, indexTs } = { ...BUILT_IN, ...contents }
  return {
    packageJson: new Template({
      strategy: new JsonFileTemplateStrategy(),
      optionsSchema: Type.Object({ libraryName: Type.String() }),
      template: packageJson,
    }),
    tsup: new Template({
      strategy: new TextFileTemplateStrategy(),
      optionsSchema: Type.Object({}),
      template: tsup,
    }),
    readmeMd: new Template({
      strategy: new TextFileTemplateStrategy(),
      optionsSchema: Type.Object({ libraryName: Type.String() }),
      template: readmeMd,
    }),
    tsconfigJson: new Template({ strategy: new JsonFileTemplateStrategy(), template: tsconfigJson }),
    indexTs: new Template({ strategy: new TextFileTemplateStrategy(), template: indexTs }),
  }
}

export const files = createFileTemplates()
