import colors from 'ansi-colors'
import cp from 'node:child_process'
import { createBuildRecord } from './createBuildRecord'
import { findCycle } from '@bemoje/queue/findCycle'
import fs from 'fs-extra'
import { getImportedPackageNames } from '@bemoje/monorepo/getImportedPackageNames'
import { getPublishedVersion } from './getPublishedVersion'
import { getRepoRootDirpath } from '@bemoje/monorepo/getRepoRootDirpath'
import { getRootPackageJson } from '@bemoje/monorepo/getRootPackageJson'
import { getWorkspaces } from '@bemoje/monorepo/getWorkspaces'
import { readWorkspace } from '@bemoje/monorepo/readWorkspace'
import upath from 'upath'

const rootDirpath = getRepoRootDirpath()
const workspace = readWorkspace(process.cwd(), rootDirpath)
const wsDirpath = workspace.path
const distDir = upath.joinSafe(wsDirpath, 'dist')
const wsDirname = upath.basename(wsDirpath)
const pkg = workspace.packageJson
const distPkgName = workspace.name

// The workspaces of this repo. A lib of the repo that this one imports is a dependency of the published package.
const workspaces = getWorkspaces(rootDirpath)
const workspaceNamed = (name: string) => workspaces.find((ws) => ws.name === name)

/**
 * The range of a dependency in the published package.json: for a lib of the repo, the range its workspace: protocol
 * stands for, as yarn publishes it ('workspace:^' is '^' and the version the lib has now).
 */
function publishedRange(name: string, range: string): string {
  if (!range.startsWith('workspace:')) {
    return range
  }
  const sibling = workspaceNamed(name)
  if (!sibling) {
    throw new Error(
      `${name} has the range ${range} in ${workspace.relativePath}/package.json, but no workspace has that name`
    )
  }
  const wanted = range.slice('workspace:'.length)
  const version = sibling.packageJson.version!
  return wanted === '*' ? version : ['^', '~'].includes(wanted) ? `${wanted}${version}` : wanted
}

// The libs of the repo depend on each other as packages do: a cycle among them is never installed the same way twice.
const cycle = findCycle([workspace.name], (name) =>
  Object.keys({
    ...workspaceNamed(name)?.packageJson.dependencies,
    ...workspaceNamed(name)?.packageJson.peerDependencies,
  }).filter((dep) => workspaceNamed(dep))
)
if (cycle) {
  console.error(colors.red(`The libs of the repo depend on each other in a cycle: ${cycle.join(' -> ')}`))
  process.exit(1)
}

// `yarn ws <lib> run build --force` builds no matter what: a build is otherwise skipped when dist holds a build of
// the files as they are now (createBuildRecord.ts), and when the version in package.json is already on npm.
const force = process.argv.includes('--force')

// The code of the published package, in dist/lib
const libFiles = ['index.js', 'index.d.ts', 'index.cjs', 'index.d.cts']

// Their source maps, published next to them. Each holds the source it maps to (sourcesContent), so a debugger shows
// the TypeScript also where the package is installed and libs/*/src is not there.
const mapFiles = ['index.js.map', 'index.cjs.map']

// Every file a build writes to dist
const builtFiles = ['package.json', 'README.md', ...[...libFiles, ...mapFiles].map((file) => `lib/${file}`)]

////

// A lib that is private is not published, so there is nothing to build it for. A new lib starts out that way
// (`yarn dk create-libs-workspace`).
if (pkg.private && !force) {
  console.log(
    `${pkg.name} is private: it is not published, so it is not built. To publish it, take "private" out of its package.json. To build anyway: yarn ws ${wsDirname} run build --force`
  )
  process.exit(0)
}

const buildRecord = createBuildRecord(rootDirpath, wsDirpath, builtFiles)

if (!force && buildRecord.isCurrent()) {
  console.log(
    `dist holds a build of the files as they are now. Skipping build. To build anyway: yarn ws ${wsDirname} run build --force`
  )
  process.exit(0)
}

const commitBeforeBuild = buildRecord.commitOfInputs()
await build()
await validateBuild()
buildRecord.save(commitBeforeBuild)

////

/**
 * Build the library bundle using tsup, then create a package.json in the dist directory with the correct dependencies and exports. Finally, copy the README.md file to the dist directory and update any links to point to the correct files.
 */
async function build() {
  const rootPkg = await getRootPackageJson()

  if (!force && getPublishedVersion(distPkgName) === pkg.version) {
    console.log(
      `Package ${distPkgName}@${pkg.version} is already published. Skipping build. To build anyway: yarn ws ${wsDirname} run build --force`
    )
    process.exit(0)
  }

  await fs.emptyDir(distDir)

  // What the library's package.json asks the installing project to provide. It goes to the published package.json as
  // it is: a peer dependency is never bundled and never repeated as a dependency. Without it a package manager warns
  // on every install that the published package does not provide what its own dependencies ask for (@bemoje/eslint
  // 2.1.2 and eslint, typescript).
  const peerDependencies = pkg.peerDependencies ?? {}

  // Everything the lib depends on stays outside the bundle, the libs of the repo that it imports too: they are
  // dependencies of the published package, installed beside it.
  const externalDeps = Array.from(
    new Set(
      Object.keys({
        ...rootPkg.dependencies,
        ...pkg.dependencies,
        ...peerDependencies,
      })
    )
  ).filter((name) => !name.startsWith('@types/') && !name.startsWith('type-fest'))

  const externalArgs = externalDeps
    .flatMap((name) => [name, `${name}/*`])
    .flat()
    .map((name) => `--external=${name}`)
    .join(' ')

  cp.execSync(`yarn tsup --dts-resolve --sourcemap --silent --config tsup.config.mjs ${externalArgs}`, {
    cwd: wsDirpath,
  })

  // The dependencies of the published package: what the library's package.json lists, with the range a lib of the
  // repo has on npm in place of its workspace: range, and below, what the built files import from the root
  // package.json.
  const dependencies: Record<string, string | undefined> = Object.fromEntries(
    Object.entries(pkg.dependencies ?? {}).map(([name, range]) => [name, publishedRange(name, range as string)])
  )

  const unlisted = []
  // Every package that the built files import, as dependency-cruiser reads them. Each has to be a dependency of the
  // published package, or one from the root package.json, which it gets the version of.
  const builtFilepaths = libFiles
    .map((file) => upath.joinSafe(distDir, 'lib', file))
    .filter((file) => fs.existsSync(file))
  for (const name of await getImportedPackageNames(builtFilepaths, wsDirpath)) {
    if (dependencies[name] || peerDependencies[name]) {
      continue
    }
    if (rootPkg.dependencies?.[name]) {
      dependencies[name] = rootPkg.dependencies[name]
    } else {
      unlisted.push(name)
    }
  }
  if (unlisted.length) {
    console.error(
      colors.red(
        `The built files import ${unlisted.join(', ')}, which ${unlisted.length > 1 ? 'are' : 'is'} not bundled and not among the dependencies of ${workspace.relativePath}/package.json: add ${unlisted.length > 1 ? 'them' : 'it'} there.`
      )
    )
    process.exit(1)
  }

  const ALL_DEPS = {
    ...rootPkg.dependencies,
    ...rootPkg.devDependencies,
    ...pkg.dependencies,
    ...pkg.devDependencies,
  }
  Object.entries(dependencies).forEach(([dep]) => {
    const asType = `@types/${dep}`
    if (ALL_DEPS[asType]) {
      dependencies[asType] = ALL_DEPS[asType]
    }
  })

  const exportDef = {
    import: { types: './lib/index.d.ts', default: './lib/index.js' },
    require: { types: './lib/index.d.cts', default: './lib/index.cjs' },
  }

  await fs.outputJson(
    upath.joinSafe(distDir, 'package.json'),
    {
      name: distPkgName,
      version: pkg.version,
      description: pkg.description,
      type: 'module',
      sideEffects: pkg.sideEffects,
      publishConfig: { access: 'public' },
      dependencies,
      ...(Object.keys(peerDependencies).length ? { peerDependencies } : {}),
      ...(pkg.peerDependenciesMeta ? { peerDependenciesMeta: pkg.peerDependenciesMeta } : {}),
      keywords: pkg.keywords,
      main: './lib/index.cjs',
      module: './lib/index.js',
      types: './lib/index.d.ts',
      files: [...libFiles, ...mapFiles].map((file) => `./lib/${file}`),
      exports: { '.': exportDef, './*': exportDef },
      repository: { ...rootPkg.repository, directory: `libs/${wsDirname}` },
      author: rootPkg.author,
      license: rootPkg.license,
    },
    { spaces: 2 }
  )

  await fs.outputFile(
    upath.joinSafe(distDir, 'README.md'),
    (await fs.readFile(upath.joinSafe(wsDirpath, 'README.md'), 'utf8')) //

      .replaceAll(/\[(\*\*.+\*\*)\]\((.+)\)/g, (_, name) => name) //
  )

  console.log(colors.green('✓ Build files created'))
}

/**
 * Validate the build by running publint and attw to ensure that the package is ready for publishing.
 */
async function validateBuild() {
  cp.execSync('npx --yes publint --level warning --pack npm', {
    cwd: distDir,
  })

  cp.execSync('npx --yes @arethetypeswrong/cli --pack dist --quiet', {})

  // Each built file is loaded. A lib of the repo that it imports is loaded from its source here, so tsx is there to
  // load TypeScript: how the published package loads its siblings from npm is not something this repo can run.
  // CJS
  const cjsFilepath = upath.joinSafe(distDir, 'index.cjs')
  const cjsOut = cp
    .execSync(`node --require tsx/cjs --require ./dist/lib/index.cjs -e "console.log('OK')"`, {
      encoding: 'utf8',
    })
    .trim()
  if (cjsOut !== 'OK') {
    console.log({ cjsOut })
    console.error(`CJS build did not produce a valid module: ${cjsFilepath}`)
    process.exit(1)
  }

  // ESM
  const mjsFilepath = upath.joinSafe(distDir, 'index.js')
  const mjsOut = cp
    .execSync(`node --import tsx --import ./dist/lib/index.js -e "console.log('OK')"`, {
      encoding: 'utf8',
    })
    .trim()
  if (mjsOut !== 'OK') {
    console.log({ mjsOut })
    console.error(`ESM build did not produce a valid module: ${mjsFilepath}`)
    process.exit(1)
  }

  console.log(colors.green('✓ Build validation success'))
}
