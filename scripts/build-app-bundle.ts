import { build } from 'tsup'
import colors from 'ansi-colors'
import cp from 'node:child_process'
import { createAppPublishedPackageJson } from '@bemoje/monorepo/createAppPublishedPackageJson'
import { createBuildRecord } from '@bemoje/monorepo/createBuildRecord'
import fs from 'fs-extra'
import { getAppBuiltFiles } from '@bemoje/monorepo/getAppBuiltFiles'
import { getAppBundleExternals } from '@bemoje/monorepo/getAppBundleExternals'
import { getAppBundleImportProblems } from '@bemoje/monorepo/getAppBundleImportProblems'
import { getImportedPackageNames } from '@bemoje/monorepo/getImportedPackageNames'
import { getPublishedVersion } from '@bemoje/monorepo/getPublishedVersion'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { parseArgs } from 'node:util'
import { readWorkspace } from '@bemoje/monorepo/readWorkspace'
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
 *   --external <name>       A dependency that is not bundled, and that the published package then lists. It has to
 *                           be a dependency of the app. Can be given more than once.
 *   --optional-import <name>  A package that the bundle imports only where it happens to be installed (a bundled
 *                           dependency that tries to load it), so that the published package need not list it. Can
 *                           be given more than once.
 *   --copy <file>           A file of the app's folder to publish as it is. Can be given more than once.
 *   --force                 Build no matter what: `yarn ws <app> run build --force`. A build is otherwise skipped
 *                           when dist holds a build of the files as they are now (createBuildRecord), and in CI
 *                           when the version in package.json is already on npm.
 *
 * Whatever the flags, and wherever the app's package.json lists them, the workspaces of this repo are always bundled:
 * an app carries everything of the repo that it uses in its one file. The build fails if the bundle still imports
 * one, or imports a package that the published package.json does not list.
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

// What every build reads besides the workspaces
const SHARED_INPUTS = [
  'scripts',
  'package.json',
  'tsconfig.json',
  'tsconfig.paths.json',
  'yarn.lock',
  '.yarnrc.yml',
]

const repoRootDirpath = getRepoRootDirpath()
const rootPackageJson = fs.readJsonSync(upath.join(repoRootDirpath, 'package.json'))
const workspaces = getWorkspaces(repoRootDirpath)
const workspace = readWorkspace(process.cwd(), repoRootDirpath)
const { name, packageJson: pkg } = workspace
const wsDirpath = workspace.path
const wsDirname = upath.basename(wsDirpath)
const distDir = upath.joinSafe(wsDirpath, 'dist')

const buildRecord = createBuildRecord(
  repoRootDirpath,
  wsDirpath,
  getAppBuiltFiles(wsDirname, flags.copy),
  SHARED_INPUTS
)
if (!flags.force && buildRecord.isCurrent()) {
  console.log(
    `dist holds a build of the files as they are now. Skipping build. To build anyway: yarn ws ${wsDirname} run build --force`
  )
  process.exit(0)
}

if (process.env.CI && !flags.force && getPublishedVersion(name, pkg.version) === pkg.version) {
  console.log(colors.green(`Package ${name}@${pkg.version} is already published. Skipping build.`))
  process.exit(0)
}

const { external, noExternal } = getAppBundleExternals({
  workspace,
  workspaces,
  bundleDependencies: flags['bundle-dependencies'],
  external: flags.external,
})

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
  noExternal,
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

const packageJson = createAppPublishedPackageJson({
  workspace,
  rootPackageJson,
  workspaces,
  external,
  copy: flags.copy,
})
await fs.outputFile(upath.joinSafe(distDir, 'package.json'), JSON.stringify(packageJson, null, 2))
for (const file of ['README.md', ...flags.copy]) {
  await fs.copyFile(upath.joinSafe(wsDirpath, file), upath.joinSafe(distDir, file))
}
console.log(colors.green('✓ Build completed'))

// Everything the bundle imports has to be there where the package is installed
const bundleFilepath = upath.joinSafe(distDir, `${wsDirname}.cjs`)
const { notBundled, unlisted } = getAppBundleImportProblems({
  imported: await getImportedPackageNames([`${wsDirname}.cjs`], distDir),
  workspaces,
  packageJson: packageJson as Parameters<typeof getAppBundleImportProblems>[0]['packageJson'],
  optionalImports: flags['optional-import'],
})
if (notBundled.length) {
  console.error(
    colors.red(
      `The bundle imports ${notBundled.join(', ')} of this repo, which should have been bundled: ${bundleFilepath}`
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

cp.execSync('npx --yes publint --level warning --pack npm', { cwd: distDir, stdio: 'inherit' })

// Both the bundle and the file that the bin points to have to start: each is run with --help
for (const extension of ['cjs', 'mjs']) {
  const filepath = upath.joinSafe(distDir, `${wsDirname}.${extension}`)
  const output = cp.execSync(`node "${filepath}" --help`, { cwd: repoRootDirpath, encoding: 'utf8' }).trim()
  if (!output.includes(wsDirname)) {
    console.log({ output })
    console.error(`The build did not produce a file that runs: ${filepath}`)
    process.exit(1)
  }
}

buildRecord.save(commitBeforeBuild)
console.log(colors.green('✓ Build validation success'))
