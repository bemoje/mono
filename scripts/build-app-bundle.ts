import { build } from 'tsup'
import colors from 'ansi-colors'
import cp from 'node:child_process'
import { createBuildRecord } from './createBuildRecord'
import fs from 'fs-extra'
import { getPublishedVersion } from './getPublishedVersion'
import { getRepoRootDirpath } from '@mono/monorepo'
import { parseArgs } from 'node:util'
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
 *   --copy <file>           A file of the app's folder to publish as it is. Can be given more than once.
 *   --force                 Build no matter what: `yarn ws <app> run build --force`. A build is otherwise skipped
 *                           when dist holds a build of the files as they are now (createBuildRecord.ts), and in CI
 *                           when the version in package.json is already on npm.
 *
 * Whatever the flags, the workspace libs (@mono/*) are devDependencies and are always bundled.
 */
const { values: flags } = parseArgs({
  options: {
    'bundle-dependencies': { type: 'boolean', default: false },
    'external': { type: 'string', multiple: true, default: [] },
    'copy': { type: 'string', multiple: true, default: [] },
    'force': { type: 'boolean', default: false },
  },
})

const repoRootDirpath = getRepoRootDirpath()
const wsDirpath = upath.normalizeSafe(process.cwd())
const wsDirname = upath.basename(wsDirpath)
const distDir = upath.joinSafe(wsDirpath, 'dist')
const packageJsonFilepath = upath.joinSafe(wsDirpath, 'package.json')
const pkg = await fs.readJson(packageJsonFilepath)
const rootPkg = await fs.readJson(upath.joinSafe(repoRootDirpath, 'package.json'))

const distPkgName = [
  pkg.publishConfig?.scope ?? (pkg.name.includes('/') ? pkg.name.split('/')[0] : undefined),
  pkg.publishConfig?.name ?? (pkg.name.includes('/') ? pkg.name.split('/').slice(1).join('/') : pkg.name),
]
  .filter(Boolean)
  .join('/')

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

// The dependencies that are not bundled, but installed together with the published package.
const dependencies: Record<string, string> = pkg.dependencies ?? {}
const external = flags['bundle-dependencies'] ? flags.external : Object.keys(dependencies)
for (const name of external) {
  if (!dependencies[name]) {
    throw new Error(`External package "${name}" must be listed in the dependencies of ${packageJsonFilepath}`)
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
  noExternal: Object.keys(dependencies).filter((name) => !external.includes(name)),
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
      dependencies: Object.fromEntries(external.map((name) => [name, dependencies[name]])),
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
