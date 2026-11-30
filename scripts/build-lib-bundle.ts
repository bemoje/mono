import { builtinModules } from 'node:module'
import colors from 'ansi-colors'
import cp from 'node:child_process'
import fs from 'fs-extra'
import { getRepoRootDirpath } from '@mono/monorepo'
import upath from 'upath'

// const repoRootDirpath = (() => {
//   const parts = upath.normalizeSafe(import.meta.dirname).split('/')
//   const i = parts.lastIndexOf('mono')
//   if (i === -1) {
//     throw new Error('Could not find repo root directory')
//   }
//   return parts.slice(0, i + 1).join('/')
// })()

const rootDirpath = getRepoRootDirpath()
const wsDirpath = upath.normalizeSafe(process.cwd())
const distDir = upath.joinSafe(wsDirpath, 'dist')
const wsDirname = upath.basename(wsDirpath)
const wsPkgPath = upath.joinSafe(wsDirpath, 'package.json')
// console.log({
//   wsDirpath,
//   distDir,
//   wsDirname,
//   rootDirpath,
//   wsPkgPath,
// })
const pkg = await fs.readJson(wsPkgPath)

const distPkgName = [
  pkg.publishConfig?.scope ?? (pkg.name.includes('/') ? pkg.name.split('/')[0] : undefined),
  pkg.publishConfig?.name ?? (pkg.name.includes('/') ? pkg.name.split('/').slice(1).join('/') : pkg.name),
]
  .filter(Boolean)
  .join('/')

// `yarn ws <lib> run build --force` builds no matter what: a build is otherwise skipped when no file changed since
// the last one, and when the version in package.json is already on npm.
const force = process.argv.includes('--force')

// The code of the published package, in dist/lib
const libFiles = ['index.js', 'index.d.ts', 'index.cjs', 'index.d.cts']

// Their source maps, published next to them. Each holds the source it maps to (sourcesContent), so a debugger shows
// the TypeScript also where the package is installed and libs/*/src is not there.
const mapFiles = ['index.js.map', 'index.cjs.map']

// Every file a build writes to dist
const builtFiles = ['package.json', 'README.md', ...[...libFiles, ...mapFiles].map((file) => `lib/${file}`)]

////

if (process.env.CI) {
  console.log('CI environment detected, skipping build hash check')
  await build()
  await validateBuild()
} else {
  const saveBuildHash = await createBuildHash()
  await build()
  await validateBuild()
  await saveBuildHash()
}

////

/**
 * Create a hash of all the source files and dependencies in the workspace to determine if a build is necessary. If the hash matches the previously saved hash, skip the build. Otherwise, return a function that will save the new hash after the build is complete.
 */
async function createBuildHash() {
  console.log('Checking for changes...')

  const buildHash = await import('./createWorkspaceHash').then((mod) => mod.createWorkspaceHash(wsDirpath))

  if (!buildHash) {
    if (force) {
      console.log('No changes detected. Building anyway (--force).')
      return async () => {}
    }
    // The saved hash only says that a build was made from these files, not that it is still there: with dist deleted,
    // or part of it, there is nothing to skip to.
    const missing = builtFiles.filter((file) => !fs.existsSync(upath.joinSafe(distDir, file)))
    if (missing.length) {
      console.log(`No changes detected, but dist is missing ${missing.join(', ')}. Building.`)
      return async () => {}
    }
    console.log('No changes detected. Skipping build.')
    process.exit(0)
  }

  const buildHashFilepath = upath.joinSafe(rootDirpath, '.cache', 'build', `${wsDirname}.build.hash`)

  console.log(`Changes detected. New hash: ${buildHash}`)

  return async () => {
    await fs.outputFile(buildHashFilepath, buildHash)
    console.log(colors.green(`✓ Hash updated`))
  }
}

/**
 * Build the library bundle using tsup, then create a package.json in the dist directory with the correct dependencies and exports. Finally, copy the README.md file to the dist directory and update any links to point to the correct files.
 */
async function build() {
  const rootPkg = await fs.readJson(upath.joinSafe(rootDirpath, 'package.json'))
  const pkg = await fs.readJson(upath.joinSafe(wsDirpath, 'package.json'))

  if (!force) {
    let npmVersion
    try {
      // --workspaces=false: this runs in a workspace's folder, where npm takes the command to be about that workspace
      // and then warns "Ignoring workspaces for specified package(s)", because a package named on the command line
      // is looked up on the registry either way.
      npmVersion = cp.execSync(`npm view ${distPkgName} version --workspaces=false`, { encoding: 'utf8' })
    } catch (_) {
      console.error(`Package @bemoje/${wsDirname} not found in npm registry.`)
      process.exit(1)
    }

    if (npmVersion.toString().trim() === pkg.version) {
      console.log(
        `Package ${distPkgName}@${pkg.version} is already published. Skipping build. To build anyway: yarn ws ${wsDirname} run build --force`
      )
      process.exit(0)
    }
  }

  await fs.emptyDir(distDir)

  // What the library's package.json asks the installing project to provide. It goes to the published package.json as
  // it is: a peer dependency is never bundled and never repeated as a dependency. Without it a package manager warns
  // on every install that the published package does not provide what its own dependencies ask for (@bemoje/eslint
  // 2.1.2 and eslint, typescript).
  const peerDependencies = pkg.peerDependencies ?? {}

  const externalDeps = Array.from(
    new Set(
      Object.keys({
        ...rootPkg.dependencies,
        // ...rootPkg.devDependencies,
        ...pkg.dependencies,
        // ...pkg.devDependencies,
        ...peerDependencies,
      })
    )
  ).filter((name) => !name.startsWith('@types/') && !name.startsWith('@mono/') && !name.startsWith('type-fest'))

  const externalArgs = externalDeps
    .flatMap((name) => [name, `${name}/*`])
    .flat()
    .map((name) => `--external=${name}`)
    .join(' ')

  cp.execSync(`yarn tsup --dts-resolve --sourcemap --silent --config tsup.config.mjs ${externalArgs}`, {
    cwd: wsDirpath,
  })

  const outCode = [
    await fs.readFile('dist/lib/index.d.ts', 'utf8'),
    await fs.readFile('dist/lib/index.js', 'utf8'),
  ].join('\n')

  const dependencies = {
    ...Object.fromEntries(
      externalDeps
        .filter((dep) => !dep.startsWith('@mono/'))
        .filter((dep) => !peerDependencies[dep])
        .filter((dep) => new RegExp(` from ["']${dep}(["']|[/][^"']+["'])`).test(outCode))
        .map((dep) => [
          dep,
          pkg.dependencies?.[dep] ||
            // || pkg.devDependencies?.[name]
            rootPkg.dependencies?.[dep],
          // || rootPkg.devDependencies?.[name]
        ])
    ),

    ...pkg.dependencies,
  }

  for (const dep of Object.keys(dependencies)) {
    if (dep.startsWith('@mono/')) {
      delete dependencies[dep]
    }
  }

  const workspaceVersions = {}
  for (const lib of await fs.readdir(upath.joinSafe(rootDirpath, 'libs'))) {
    const libPkgPath = upath.joinSafe(rootDirpath, 'libs', lib, 'package.json')
    if (await fs.pathExists(libPkgPath)) {
      Object.assign(workspaceVersions, (await fs.readJson(libPkgPath)).dependencies)
    }
  }
  const versions = {
    ...workspaceVersions,
    ...rootPkg.dependencies,
    ...pkg.dependencies,
  }
  const unlisted = []
  for (const name of await importedPackages(libFiles)) {
    if (dependencies[name] || peerDependencies[name]) {
      continue
    }
    if (name.startsWith('@mono/') || !versions[name]) {
      unlisted.push(name)
    } else {
      dependencies[name] = versions[name]
    }
  }
  if (unlisted.length) {
    console.error(
      colors.red(
        `The built files import ${unlisted.join(', ')}, which ${unlisted.length > 1 ? 'are' : 'is'} not bundled and not a dependency in any package.json of the workspace: add ${unlisted.length > 1 ? 'them' : 'it'} to the dependencies of the library that imports ${unlisted.length > 1 ? 'them' : 'it'}.`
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
 * The names of the packages that the built files of dist/lib import: every `from '...'`, `import('...')` and
 * `require('...')` that is not a relative path and not one of node's own modules, cut down to the package's name.
 */
async function importedPackages(files: string[]) {
  const names = new Set()
  for (const file of files) {
    const filepath = upath.joinSafe(distDir, 'lib', file)
    if (!(await fs.pathExists(filepath))) {
      continue
    }
    // Without comments: a bundled declaration file carries its packages' doc comments, whose examples import by name
    // (type-fest's do), and those are not imports of the built file
    const code = (await fs.readFile(filepath, 'utf8'))
      .replaceAll(/\/\*[\s\S]*?\*\//g, '')
      .replaceAll(/^\s*\/\/.*$/gm, '')
    for (const match of code.matchAll(
      /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|\bimport\s+)["']([^"'\n]+)["']/g
    )) {
      const specifier = match[1]
      if (specifier.startsWith('.') || specifier.startsWith('/') || specifier.startsWith('node:')) {
        continue
      }
      const name = specifier.startsWith('@') ? specifier.split('/').slice(0, 2).join('/') : specifier.split('/')[0]
      if (!builtinModules.includes(name)) {
        names.add(name)
      }
    }
  }
  return [...names].sort().filter(Boolean) as string[]
}

/**
 * Validate the build by running publint and attw to ensure that the package is ready for publishing.
 */
async function validateBuild() {
  cp.execSync('npx --yes publint --level warning --pack npm', {
    cwd: distDir,
  })

  cp.execSync('npx --yes @arethetypeswrong/cli --pack dist --quiet', {})

  // CJS
  const cjsFilepath = upath.joinSafe(distDir, 'index.cjs')
  const cjsOut = cp
    .execSync(`node --require ./dist/lib/index.cjs -e "console.log('OK')"`, {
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
    .execSync(`node --import ./dist/lib/index.js -e "console.log('OK')"`, {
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
