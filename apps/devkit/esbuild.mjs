import * as esbuild from 'esbuild'
import colors from 'ansi-colors'
import cp from 'child_process'
import fs from 'fs-extra'
import upath from 'upath'

// inline repo root discovery
const repoRootDirpath = (() => {
  const parts = upath.normalizeSafe(import.meta.dirname).split('/')
  const i = parts.lastIndexOf('mono')
  if (i === -1) {
    throw new Error('Could not find repo root directory')
  }
  return parts.slice(0, i + 1).join('/')
})()
const wsDirpath = upath.normalizeSafe(import.meta.dirname)
const wsDirname = upath.basename(wsDirpath)
const tsconfigFilepath = upath.joinSafe(wsDirpath, 'tsconfig.json')
const indexFilepath = upath.joinSafe(wsDirpath, 'src', 'main.ts')
const distDir = upath.joinSafe(wsDirpath, 'dist')
const indexOutFilepath = upath.joinSafe(distDir, `${wsDirname}.cjs`)
const indexOutMjsFilepath = upath.joinSafe(distDir, `./${wsDirname}.mjs`)
const packageJsonFilepath = upath.joinSafe(wsDirpath, 'package.json')
const pkg = await fs.readJson(packageJsonFilepath)
const rootPkg = await fs.readJson(upath.joinSafe(repoRootDirpath, 'package.json'))

const distPkgName = [
  pkg.publishConfig?.scope ?? (pkg.name.includes('/') ? pkg.name.split('/')[0] : undefined),
  pkg.publishConfig?.name ?? (pkg.name.includes('/') ? pkg.name.split('/').slice(1).join('/') : pkg.name),
]
  .filter(Boolean)
  .join('/')

if (process.env.CI) {
  let npmVersion
  try {
    npmVersion = cp.execSync(`npm view ${distPkgName} version`, { encoding: 'utf8' })
  } catch (_) {
    console.error(`Package ${distPkgName} not found in npm registry.`)
    process.exit(1)
  }

  if (npmVersion.toString().trim() === pkg.version) {
    console.log(colors.green(`Package ${distPkgName}@${pkg.version} is already published. Skipping build.`))
    process.exit(0)
  }
}

// Packages that are not bundled, but installed together with the published package.
// dependency-cruiser is ESM-only and uses top-level await, which a CJS bundle cannot contain.
const external = ['dependency-cruiser']
for (const name of external) {
  if (!pkg.dependencies?.[name]) {
    throw new Error(`External package "${name}" must be listed in the dependencies of ${packageJsonFilepath}`)
  }
}

// build with esbuild
console.log('Build started')
await fs.emptyDir(distDir)

await esbuild.build({
  entryPoints: [indexFilepath],
  bundle: true,
  outfile: indexOutFilepath,
  tsconfig: tsconfigFilepath,
  platform: 'node',
  format: 'cjs',
  target: ['node20', 'esnext'],
  minify: false,
  mainFields: ['module', 'main'],
  treeShaking: true,
  external,
  banner: { js: '#!/usr/bin/env node' },
  // Writes <name>.cjs.map next to the bundle, with the source it maps to inside it (sourcesContent).
  sourcemap: true,
  logOverride: { 'empty-import-meta': 'silent' },
})

// The file that the bin of the package points to. It turns source maps on and then loads the bundle, in that order:
// node reads the map of a file only if source maps are on when it loads the file, so the bundle cannot do it for
// itself. With them on, the stack trace of an error names the line in the TypeScript source.
await fs.outputFile(
  indexOutMjsFilepath,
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
      files: [`${wsDirname}.mjs`, `${wsDirname}.cjs`, `${wsDirname}.cjs.map`],
      license: rootPkg.license,
      author: rootPkg.author,
      repository: { ...rootPkg.repository, directory: `apps/${wsDirname}` },
      scripts: undefined,
      dependencies: Object.fromEntries(external.map((name) => [name, pkg.dependencies[name]])),
      devDependencies: undefined,
      packageManager: undefined,
      publishConfig: undefined,
    },
    null,
    2
  )
)

console.log(colors.green('✓ Build completed'))

cp.execSync('npx --yes publint --level warning --pack npm', {
  cwd: distDir,
  stdio: 'inherit',
})

// CJS
const cjsFilepath = upath.joinSafe(distDir, `${wsDirname}.cjs`)
const cjsOut = cp
  .execSync(`node ${cjsFilepath} --help`, {
    cwd: repoRootDirpath,
    encoding: 'utf8',
  })
  .trim()
if (!cjsOut.includes(wsDirname)) {
  console.log({ cjsOut })
  console.error(`CJS build did not produce a valid module: ${cjsFilepath}`)
  process.exit(1)
}

// ESM
const mjsFilepath = upath.joinSafe(distDir, `${wsDirname}.mjs`)
const mjsOut = cp
  .execSync(`node ${mjsFilepath} --help`, {
    cwd: repoRootDirpath,
    encoding: 'utf8',
  })
  .trim()
if (!mjsOut.includes(wsDirname)) {
  console.log({ mjsOut })
  console.error(`ESM build did not produce a valid module: ${mjsFilepath}`)
  process.exit(1)
}

console.log(colors.green('✓ Build validation success'))
