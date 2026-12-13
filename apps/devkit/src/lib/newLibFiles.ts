import { RepoRootFile } from '@bemoje/monorepo/RepoRootFile'
import { WorkspaceEntryFile } from '@bemoje/monorepo/WorkspaceEntryFile'
import { WorkspaceFolder } from '@bemoje/monorepo/WorkspaceFolder'
import { readmePartTags } from './spliceReadmePart'

/** The index of a lib, as a path from its folder. */
const INDEX = `${WorkspaceFolder.src}/${WorkspaceEntryFile.lib}`

/**
 * The package.json of a new lib. It is private: nothing builds or publishes it until "private" is taken out, and then
 * it is published under the name it has. It has no scripts: devkit builds and publishes it from the repo root.
 *
 * @param packageManager - The `packageManager` of the root package.json.
 */
export function renderPackageJsonOfNewLib(libraryName: string, packageManager: string | undefined): string {
  return renderJson({
    name: libraryName,
    version: '0.0.1',
    description: '',
    keywords: [],
    packageManager,
    type: 'module',
    private: true,
    module: INDEX,
    sideEffects: false,
    publishConfig: { access: 'public' },
    dependencies: {},
    devDependencies: { tsup: '^8.5.1' },
    exports: { '.': `./${INDEX}` },
  })
}

/** The tsup.config.ts of a new lib: the base that every lib of the repo spreads (tsup.config.base.ts). */
export function renderTsupConfigOfNewLib(): string {
  return renderLines([
    `import base from '../../tsup.config.base.ts'`,
    `import { defineConfig } from 'tsup'`,
    '',
    '// What this lib builds differently from the base goes after it',
    'export default defineConfig({ ...base })',
  ])
}

/** The README.md of a new lib, with the two tags that the task readme writes the list of its exports between. */
export function renderReadmeOfNewLib(libraryName: string): string {
  return renderLines([`# ${libraryName}`, '', '## Exports', '', ...readmePartTags('EXPORTS')])
}

/** The tsconfig.json of a new lib. */
export function renderTsconfigJsonOfNewLib(): string {
  return renderJson({ extends: `../../${RepoRootFile.tsconfig}` })
}

/**
 * The src/index.ts of a new lib, as the task index-ts writes it for a lib that exports nothing: a module, and not an
 * empty file, which the task empty-files would delete.
 */
export function renderIndexTsOfNewLib(): string {
  return renderLines(['export {}'])
}

function renderJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`
}

function renderLines(lines: string[]): string {
  return `${lines.join('\n')}\n`
}
