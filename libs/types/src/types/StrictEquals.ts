import type { IsDeepEqual } from './IsDeepEqual'

/**
 * Test equality with strict matching strategty.
 * @returns {<T>|never }
 */
export type StrictEquals<T, Target> =
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  T extends any ? (IsDeepEqual<T, Target> extends true ? T : never) : never
