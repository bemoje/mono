/** How each package manager is known in a repo, and its arguments to run a script or a package that is not installed. */
const PACKAGE_MANAGERS = {
  yarn: {
    lockfile: 'yarn.lock',
    argumentsToRunScript: (name: string, args: readonly string[]) => ['run', name, ...args],
    // -q: what it prints while it fetches the package is left out
    argumentsToRunPackageThatIsNotInstalled: (spec: string, bin: string, args: readonly string[]) => [
      'dlx',
      '-q',
      '-p',
      spec,
      bin,
      ...args,
    ],
  },
  pnpm: {
    lockfile: 'pnpm-lock.yaml',
    // pnpm hands every word after the name of the script to the script
    argumentsToRunScript: (name: string, args: readonly string[]) => ['run', name, ...args],
    argumentsToRunPackageThatIsNotInstalled: (spec: string, bin: string, args: readonly string[]) => [
      `--package=${spec}`,
      'dlx',
      bin,
      ...args,
    ],
  },
  npm: {
    lockfile: 'package-lock.json',
    // Without `--`, npm takes a flag meant for the script as its own
    argumentsToRunScript: (name: string, args: readonly string[]) => [
      'run',
      name,
      ...(args.length ? ['--', ...args] : []),
    ],
    argumentsToRunPackageThatIsNotInstalled: (spec: string, bin: string, args: readonly string[]) => [
      'exec',
      '--yes',
      `--package=${spec}`,
      '--',
      bin,
      ...args,
    ],
  },
} as const

export default PACKAGE_MANAGERS
