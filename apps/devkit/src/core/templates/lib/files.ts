import type { DevkitFileTemplates } from '@bemoje/monorepo/DevkitFileTemplates'
import { JsonFileTemplateStrategy } from '@bemoje/template/JsonFileTemplateStrategy'
import { LibBuiltFile } from '@bemoje/monorepo/LibBuiltFile'
import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import { Template } from '@bemoje/template/Template'
import { TextFileTemplateStrategy } from '@bemoje/template/TextFileTemplateStrategy'
import { Type } from '@sinclair/typebox'
import { WorkspaceBuildFile } from '@bemoje/monorepo/WorkspaceBuildFile'
import { WorkspaceEntryFile } from '@bemoje/monorepo/WorkspaceEntryFile'
import { WorkspaceFolder } from '@bemoje/monorepo/WorkspaceFolder'
import fs from 'fs-extra'
import { getRootPackageJsonPath } from '@bemoje/monorepo/getRootPackageJsonPath'
import upath from 'upath'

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

// What a repo gets that sets none of them in the devkit part of its repo.config.ts. A new lib is private: nothing
// builds or publishes it until "private" is taken out of its package.json, and then it is published under the name it
// has. It has no scripts: devkit builds and publishes it from the repo root (yarn dk build-lib <dirname>, yarn dk
// publish <dirname>).
// The index of a lib, in its folder
const INDEX = `${WorkspaceFolder.src}/${WorkspaceEntryFile.lib}`

const BUILT_IN: DevkitFileTemplates = {
  packageJson: {
    name: '{{libraryName}}',
    version: '0.0.1',
    description: '',
    keywords: [],
    packageManager: getRepoRootPkg().packageManager,
    type: 'module',
    private: true,
    module: INDEX,
    sideEffects: false,
    publishConfig: { access: 'public' },
    dependencies: {},
    devDependencies: { tsup: '^8.5.1' },
    exports: { '.': `./${INDEX}` },
  },
  tsup: [
    `import { defineConfig } from 'tsup'`,
    ``,
    `// @type {import('tsup').defineConfig}`,
    `export default defineConfig({`,
    `  entry: ['${INDEX}'],`,
    `  splitting: false,`,
    `  bundle: true,`,
    `  skipNodeModulesBundle: true,`,
    `  platform: 'node',`,
    `  treeshake: 'recommended',`,
    `  tsconfig: '${WorkspaceBuildFile.tsconfig}',`,
    `  target: 'esnext',`,
    `  format: ['esm'],`,
    `  dts: '${INDEX}',`,
    `  outDir: '${WorkspaceFolder.build}/${upath.dirname(LibBuiltFile.code)}',`,
    `  removeNodeProtocol: false,`,
    `})`,
    ``,
  ],
  // The task readme writes the list of the lib's exports between the two markers
  readmeMd: ['# {{libraryName}}', '', '## Exports', '', '<!-- EXPORTS_START -->', '<!-- EXPORTS_END -->', ''],
  tsconfigJson: { extends: `../../${RepoRootFile.tsconfig}` },
  // What the task index-ts writes for a lib that exports nothing: a module, and not an empty file, which the task
  // empty-files would delete
  indexTs: ['export {}', ''],
}

/**
 * The templates of the files of a new lib: the built-in ones, with those the repo sets in the devkit part of its
 * repo.config.ts (`templates.files`) in their place.
 *
 * @throws {Error} If a content leaves out a variable of its template.
 */
export function createFileTemplates(contents: Partial<DevkitFileTemplates> = {}) {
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
