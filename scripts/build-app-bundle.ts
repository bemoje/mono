import { build } from 'tsup'
import colors from 'ansi-colors'
import cp from 'node:child_process'
import { createBuildRecord } from './createBuildRecord'
import fs from 'fs-extra'
import { getImportedPackageNames } from '@mono/monorepo/getImportedPackageNames'
import { getPublishedVersion } from './getPublishedVersion'
import { getRepoRootDirpath } from '@mono/monorepo/getRepoRootDirpath'
import { getRootPackageJson } from '@mono/monorepo/getRootPackageJson'
import { getWorkspaces } from '@mono/monorepo/getWorkspaces'
import { parseArgs } from 'node:util'
import { publishedNameOf } from './publishedNameOf'
import { readWorkspace } from '@mono/monorepo/readWorkspace'
import upath from 'upath'

/**
 * Builds the app in the current directory into ./dist: one CommonJS bundle of src/main.ts, its source map, the file
 * that the bin of the package points to, and the package.json that is published. Then checks what it built.
 *
 * It is the `build` script of each app's package.json, and it bundles with tsup, as the libs do
 * (build-lib-bundle.ts).
 *
 *   --bundle-dependencies   Bundle the app's dependencies too, so that the published package has none. Without it
 *                           every dependency stays an import, and the published package lists them all.
 *   --external <name>       With --bundle-dependencies: a dependency that is not bundled after all, and that the
 *                           published package then lists. Can be given more than once.
 *   --optional-import <name>  A package that the bundle imports only where it happens to be installed (a bundled
 *                           dependency that tries to load it), so that the published package need not list it. Can
 *                           be given more than once.
 *   --copy <file>           A file of the app's folder to publish as it is. Can be given more than once.
 *   --force                 Build no matter what: `yarn ws <app> run build --force`. A build is otherwise skipped
 *                           when dist holds a build of the files as they are now (createBuildRecord.ts), and in CI
 *                           when the version in package.json is already on npm.
 *
 * Whatever the flags, and wherever the app's package.json lists them, the workspaces of this repo (@mono/*) are
 * always bundled: they are not published under the names they have here, so a published package cannot import one.
 * The build fails if the bundle still imports one, or imports a package that the published package.json does not
 * list.
 */
const { values: flags } = parseArgs({
  options: {
    'bundle-dependencies': { type: 'boolean', default: false },
    'external': { type: 'string', multiple: true, default: [] },
    'optional-import': { type: 'string', multiple: true, default: [] },
    'copy': { type: 'string', multiple: true, default: [] },
    'force': { type: 'boolean', default: false },
  },
})

const repoRootDirpath = getRepoRootDirpath()
const workspace = readWorkspace(process.cwd(), repoRootDirpath)
const wsDirpath = workspace.path
const wsDirname = upath.basename(wsDirpath)
const distDir = upath.joinSafe(wsDirpath, 'dist')
const pkg = workspace.packageJson
const rootPkg = await getRootPackageJson()
const distPkgName = publishedNameOf(workspace)

// Every file a build writes to dist
const builtFiles = [
  `${wsDirname}.cjs`,
  `${wsDirname}.cjs.map`,
  `${wsDirname}.mjs`,
  'package.json',
  'README.md',
  ...flags.copy,
]

const buildRecord = createBuildRecord(repoRootDirpath, wsDirpath, builtFiles)

if (!flags.force && buildRecord.isCurrent()) {
  console.log(
    `dist holds a build of the files as they are now. Skipping build. To build anyway: yarn ws ${wsDirname} run build --force`
  )
  process.exit(0)
}

if (process.env.CI && !flags.force && getPublishedVersion(distPkgName) === pkg.version) {
  console.log(colors.green(`Package ${distPkgName}@${pkg.version} is already published. Skipping build.`))
  process.exit(0)
}

// The workspaces of this repo. One that the app imports is bundled, whatever the flags and wherever the app's
// package.json lists it.
const repoWorkspaceNames = getWorkspaces(repoRootDirpath).map((ws) => ws.name)
const isRepoWorkspace = (name: string) => repoWorkspaceNames.includes(name)
for (const name of flags.external.filter(isRepoWorkspace)) {
  throw new Error(`"${name}" is a workspace of this repo: it is always bundled, so it cannot be --external`)
}

// The dependencies that are not bundled, but installed together with the published package.
const dependencies = (pkg.dependencies ?? {}) as Record<string, string>
const external = (flags['bundle-dependencies'] ? flags.external : Object.keys(dependencies)).filter(
  (name) => !isRepoWorkspace(name)
)
for (const name of external) {
  if (!dependencies[name]) {
    throw new Error(
      `External package "${name}" must be listed in the dependencies of ${workspace.relativePath}/package.json`
    )
  }
}

console.log('Build started')
const commitBeforeBuild = buildRecord.commitOfInputs()
await fs.emptyDir(distDir)

await build({
  // No tsup.config file is looked for: everything is said here
  config: false,
  entry: { [wsDirname]: upath.joinSafe(wsDirpath, 'src', 'main.ts') },
  outDir: distDir,
  format: ['cjs'],
  outExtension: () => ({ js: '.cjs' }),
  // Not the app's own tsconfig.json: see the file for why
  tsconfig: upath.joinSafe(repoRootDirpath, 'scripts', 'tsconfig.app-build.json'),
  platform: 'node',
  target: ['node20', 'esnext'],
  bundle: true,
  splitting: false,
  minify: false,
  // Off, a function is not wrapped in a call that sets its name: the bundle is smaller, and a function that
  // linkedin-resume hands to the browser (page.evaluate) carries no such call with it.
  keepNames: false,
  dts: false,
  clean: false,
  silent: true,
  // tsup leaves the dependencies of package.json out of the bundle by itself. The ones named here go in after all.
  external,
  // A name here is bundled even where tsup would leave it out (it leaves out dependencies and peerDependencies)
  noExternal: [...Object.keys(dependencies).filter((name) => !external.includes(name)), ...repoWorkspaceNames],
  banner: { js: '#!/usr/bin/env node' },
  // Writes <name>.cjs.map next to the bundle, with the source it maps to inside it (sourcesContent).
  sourcemap: true,
  esbuildOptions(options) {
    options.mainFields = ['module', 'main']
    options.treeShaking = true
    options.logOverride = { 'empty-import-meta': 'silent' }
  },
})

// The file that the bin of the package points to. It turns source maps on and then loads the bundle, in that order:
// node reads the map of a file only if source maps are on when it loads the file, so the bundle cannot do it for
// itself. With them on, the stack trace of an error names the line in the TypeScript source.
await fs.outputFile(
  upath.joinSafe(distDir, `${wsDirname}.mjs`),
  `#!/usr/bin/env node\nprocess.setSourceMapsEnabled?.(true);\nawait import("./${wsDirname}.cjs");\n`
)

// What the published package asks an installing project for, besides its dependencies. A workspace of this repo is
// taken out: it is in the bundle.
const withoutRepoWorkspaces = (packages: Partial<Record<string, unknown>> | undefined) => {
  const kept = Object.entries(packages ?? {}).filter(([name]) => !isRepoWorkspace(name))
  return kept.length ? Object.fromEntries(kept) : undefined
}
const publishedDependencies = Object.fromEntries(external.map((name) => [name, dependencies[name]]))
const publishedPeerDependencies = withoutRepoWorkspaces(pkg.peerDependencies)

await fs.outputFile(
  upath.joinSafe(distDir, 'package.json'),
  JSON.stringify(
    {
      ...pkg,
      name: distPkgName,
      bin: { [wsDirname]: `./${wsDirname}.mjs` },
      main: `./${wsDirname}.cjs`,
      module: `./${wsDirname}.mjs`,
      files: [`${wsDirname}.mjs`, `${wsDirname}.cjs`, `${wsDirname}.cjs.map`, ...flags.copy],
      license: rootPkg.license,
      author: rootPkg.author,
      repository: { ...rootPkg.repository, directory: `apps/${wsDirname}` },
      scripts: undefined,
      dependencies: publishedDependencies,
      peerDependencies: publishedPeerDependencies,
      peerDependenciesMeta: withoutRepoWorkspaces(pkg.peerDependenciesMeta),
      optionalDependencies: withoutRepoWorkspaces(pkg.optionalDependencies),
      devDependencies: undefined,
      packageManager: undefined,
      publishConfig: undefined,
    },
    null,
    2
  )
)

for (const file of ['README.md', ...flags.copy]) {
  await fs.copyFile(upath.joinSafe(wsDirpath, file), upath.joinSafe(distDir, file))
}

console.log(colors.green('✓ Build completed'))

// Everything the bundle imports has to be there where the package is installed: a workspace of this repo is not
// (it has to be in the bundle), and a package only when the published package.json lists it.
const imported = await getImportedPackageNames([`${wsDirname}.cjs`], distDir)
const notBundled = imported.filter(isRepoWorkspace)
const unlisted = imported.filter(
  (name) =>
    !isRepoWorkspace(name) &&
    !publishedDependencies[name] &&
    !publishedPeerDependencies?.[name] &&
    !flags['optional-import'].includes(name)
)
if (notBundled.length) {
  console.error(
    colors.red(
      `The bundle imports ${notBundled.join(', ')} of this repo, which should have been bundled: ${upath.joinSafe(distDir, `${wsDirname}.cjs`)}`
    )
  )
}
if (unlisted.length) {
  console.error(
    colors.red(
      `The bundle imports ${unlisted.join(', ')}, which the published package.json does not list: add ${unlisted.length > 1 ? 'them' : 'it'} to the dependencies of ${workspace.relativePath}/package.json, or bundle ${unlisted.length > 1 ? 'them' : 'it'}. For a package that is imported only where it happens to be installed: --optional-import <name>.`
    )
  )
}
if (notBundled.length || unlisted.length) {
  process.exit(1)
}

cp.execSync('npx --yes publint --level warning --pack npm', {
  cwd: distDir,
  stdio: 'inherit',
})

// Both the bundle and the file that the bin points to have to start: each is run with --help
for (const extension of ['cjs', 'mjs']) {
  const filepath = upath.joinSafe(distDir, `${wsDirname}.${extension}`)
  const output = cp.execSync(`node ${filepath} --help`, { cwd: repoRootDirpath, encoding: 'utf8' }).trim()
  if (!output.includes(wsDirname)) {
    console.log({ output })
    console.error(`The build did not produce a file that runs: ${filepath}`)
    process.exit(1)
  }
}

buildRecord.save(commitBeforeBuild)

console.log(colors.green('✓ Build validation success'))
