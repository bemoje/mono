import { JsonFileTemplateStrategy } from '@bemoje/template/JsonFileTemplateStrategy'
import { Template } from '@bemoje/template/Template'
import { TextFileTemplateStrategy } from '@bemoje/template/TextFileTemplateStrategy'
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
// taken out of its package.json, and then it is published under the name it has. It has no scripts: devkit builds and
// publishes it from the repo root (yarn dk build-lib <dirname>, yarn dk publish <dirname>).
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
    dependencies: {},
    devDependencies: { tsup: '^8.5.1' },
    exports: { '.': './src/index.ts' },
  },
  tsup: [
    `import { defineConfig } from 'tsup'`,
    ``,
    `// @type {import('tsup').defineConfig}`,
    `export default defineConfig({`,
    `  entry: ['src/index.ts'],`,
    `  splitting: false,`,
    `  bundle: true,`,
    `  skipNodeModulesBundle: true,`,
    `  platform: 'node',`,
    `  treeshake: 'recommended',`,
    `  tsconfig: 'tsconfig.json',`,
    `  target: 'esnext',`,
    `  format: ['esm'],`,
    `  dts: 'src/index.ts',`,
    `  dtsResolve: true,`,
    `  outDir: 'dist/lib',`,
    `  removeNodeProtocol: false,`,
    `})`,
    ``,
  ],
  // build-readme writes the list of the lib's exports between the two markers
  readmeMd: ['# {{libraryName}}', '', '## Exports', '', '<!-- EXPORTS_START -->', '<!-- EXPORTS_END -->', ''],
  tsconfigJson: { extends: `../../${tsconfigBaseJsonBasename}` },
  // What fix-index-ts writes for a lib that exports nothing: a module, and not an empty file, which fix-empty-files
  // would delete
  indexTs: ['export {}', ''],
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
