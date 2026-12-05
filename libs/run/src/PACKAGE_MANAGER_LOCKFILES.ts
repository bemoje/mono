/** The lock file that each package manager writes in the root of a repo. */
export const PACKAGE_MANAGER_LOCKFILES = {
  yarn: 'yarn.lock',
  pnpm: 'pnpm-lock.yaml',
  npm: 'package-lock.json',
} as const
