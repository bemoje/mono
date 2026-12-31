import type { PackageManager } from './PackageManager'

/** The package manager that a package.json names, npm where it names none. */
export function findPackageManager(packageManagerField: string = ''): PackageManager {
  if (/^yarn@[01]\./.test(packageManagerField)) {
    return 'yarn-classic'
  }
  const others = ['yarn', 'pnpm'] as const
  return (
    others.find((name) => {
      return packageManagerField.startsWith(`${name}@`)
    }) ?? 'npm'
  )
}
