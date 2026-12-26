import semver from 'semver'

/**
 * Whether `to` is a higher version than `from`. False when either is missing or not valid semver: what cannot be shown
 * to be raised accounts for no change.
 */
export function isVersionRaised(from: string | undefined, to: string | undefined): boolean {
  return !!semver.valid(from) && !!semver.valid(to) && semver.gt(to!, from!)
}
