import colors from 'ansi-colors'
import cp from 'node:child_process'
import { createBuildRecord } from '@bemoje/monorepo/createBuildRecord'
import { createLibPublishedPackageJson } from '@bemoje/monorepo/createLibPublishedPackageJson'
import { findWorkspaceDependencyCycle } from '@bemoje/monorepo/findWorkspaceDependencyCycle'
import fs from 'fs-extra'
import { getImportedPackageNames } from '@bemoje/monorepo/getImportedPackageNames'
import { getLibBuiltFiles } from '@bemoje/monorepo/getLibBuiltFiles'
import { getLibBundleExternals } from '@bemoje/monorepo/getLibBundleExternals'
import { getPublishedVersion } from '@bemoje/monorepo/getPublishedVersion'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { readWorkspace } from '@bemoje/monorepo/readWorkspace'
import { stripReadmeLinks } from '@bemoje/monorepo/stripReadmeLinks'
import upath from 'upath'

// What every build reads besides the workspaces
const SHARED_INPUTS = [
  'scripts',
  'package.json',
  'tsconfig.json',
  'tsconfig.paths.json',
  'yarn.lock',
  '.yarnrc.yml',
]

const rootDirpath = getRepoRootDirpath()
const rootPackageJson = fs.readJsonSync(upath.join(rootDirpath, 'package.json'))
const workspaces = getWorkspaces(rootDirpath)
const workspace = readWorkspace(process.cwd(), rootDirpath)
const { name, packageJson: pkg } = workspace
const wsDirpath = workspace.path
const wsDirname = upath.basename(wsDirpath)
const distDir = upath.joinSafe(wsDirpath, 'dist')

// `yarn ws <lib> run build --force` builds no matter what: a build is otherwise skipped when dist holds a build of
// the files as they are now (createBuildRecord), and in CI when the version in package.json is already on npm.
const force = process.argv.includes('--force')

// A lib that is private is not published, so there is nothing to build it for. A new lib starts out that way
// (`yarn dk create-libs-workspace`).
if (pkg.private && !force) {
  console.log(
    `${name} is private: it is not published, so it is not built. To publish it, take "private" out of its package.json. To build anyway: yarn ws ${wsDirname} run build --force`
  )
  process.exit(0)
}

// The libs of the repo depend on each other as packages do: a cycle among them cannot be published
const cycle = findWorkspaceDependencyCycle(workspace, workspaces)
if (cycle) {
  console.error(colors.red(`The libs of the repo depend on each other in a cycle: ${cycle.join(' -> ')}`))
  process.exit(1)
}

const buildRecord = createBuildRecord(rootDirpath, wsDirpath, getLibBuiltFiles(), SHARED_INPUTS)
if (!force && buildRecord.isCurrent()) {
  console.log(
    `dist holds a build of the files as they are now. Skipping build. To build anyway: yarn ws ${wsDirname} run build --force`
  )
  process.exit(0)
}

// npm is asked only in CI, as for an app: elsewhere a build that is not current is made, also offline
if (process.env.CI && !force && getPublishedVersion(name, pkg.version) === pkg.version) {
  console.log(`Package ${name}@${pkg.version} is already published. Skipping build.`)
  process.exit(0)
}

const commitBeforeBuild = buildRecord.commitOfInputs()
await fs.emptyDir(distDir)

const externalArgs = getLibBundleExternals(pkg, rootPackageJson)
  .flatMap((dep) => [dep, `${dep}/*`])
  .map((dep) => `--external=${dep}`)
  .join(' ')
const tsconfig = upath.joinSafe(rootDirpath, 'scripts', 'tsconfig.lib-build.json')
cp.execSync(
  `yarn tsup --dts-resolve --sourcemap --silent --config tsup.config.mjs --tsconfig "${tsconfig}" ${externalArgs}`,
  {
    cwd: wsDirpath,
  }
)

const codeFiles = getLibBuiltFiles().filter((file) => file.startsWith('lib/') && !file.endsWith('.map'))
const { packageJson, unlisted } = createLibPublishedPackageJson({
  workspace,
  rootPackageJson,
  workspaces,
  imported: await getImportedPackageNames(
    codeFiles.map((file) => upath.joinSafe(distDir, file)),
    wsDirpath
  ),
})
if (unlisted.length) {
  console.error(
    colors.red(
      `The built files import ${unlisted.join(', ')}, which ${unlisted.length > 1 ? 'are' : 'is'} not bundled and not among the dependencies of ${workspace.relativePath}/package.json: add ${unlisted.length > 1 ? 'them' : 'it'} there.`
    )
  )
  process.exit(1)
}
await fs.outputJson(upath.joinSafe(distDir, 'package.json'), packageJson, { spaces: 2 })
await fs.outputFile(
  upath.joinSafe(distDir, 'README.md'),
  stripReadmeLinks(await fs.readFile(upath.joinSafe(wsDirpath, 'README.md'), 'utf8'))
)
console.log(colors.green('✓ Build files created'))

// The package is checked as npm packs it
cp.execSync('npx --yes publint --level warning --pack npm', { cwd: distDir })
cp.execSync('npx --yes @arethetypeswrong/cli --pack dist --quiet', { cwd: wsDirpath })

// Each built file is loaded. A lib of the repo that it imports is loaded from its source here, so tsx is there to
// load TypeScript: how the published package loads its siblings from npm is not something this repo can run.
for (const [file, loader] of [
  ['lib/index.cjs', '--require tsx/cjs --require'],
  ['lib/index.js', '--import tsx --import'],
]) {
  const out = cp
    .execSync(`node ${loader} "./dist/${file}" -e "console.log('OK')"`, { cwd: wsDirpath, encoding: 'utf8' })
    .trim()
  if (out !== 'OK') {
    console.log({ out })
    console.error(`The build did not produce a module that loads: ${upath.joinSafe(distDir, file)}`)
    process.exit(1)
  }
}

buildRecord.save(commitBeforeBuild)
console.log(colors.green('✓ Build validation success'))
