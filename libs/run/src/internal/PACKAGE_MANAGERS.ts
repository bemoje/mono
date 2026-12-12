/** The arguments of each package manager to run a script or a package that is not installed. */
const PACKAGE_MANAGERS = {
  yarn: {
    argumentsToRunScript: (name: string, args: readonly string[]) => {return ['run', name, ...args]},
    // -q: what it prints while it fetches the package is left out
    argumentsToRunPackageThatIsNotInstalled: (spec: string, bin: string, args: readonly string[]) => {return [
      'dlx',
      '-q',
      '-p',
      spec,
      bin,
      ...args,
    ]},
  },
  pnpm: {
    // pnpm hands every word after the name of the script to the script
    argumentsToRunScript: (name: string, args: readonly string[]) => {return ['run', name, ...args]},
    argumentsToRunPackageThatIsNotInstalled: (spec: string, bin: string, args: readonly string[]) => {return [
      `--package=${spec}`,
      'dlx',
      bin,
      ...args,
    ]},
  },
  npm: {
    // Without `--`, npm takes a flag meant for the script as its own
    argumentsToRunScript: (name: string, args: readonly string[]) => {return [
      'run',
      name,
      ...(args.length ? ['--', ...args] : []),
    ]},
    argumentsToRunPackageThatIsNotInstalled: (spec: string, bin: string, args: readonly string[]) => {return [
      'exec',
      '--yes',
      `--package=${spec}`,
      '--',
      bin,
      ...args,
    ]},
  },
} as const

export default PACKAGE_MANAGERS
