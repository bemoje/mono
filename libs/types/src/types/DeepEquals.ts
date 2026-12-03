import type { IsDeepEqual } from './IsDeepEqual'

/**
 * Deep equality aka. structuraæ equality aka. exacy matching
 * @returns {<T>|never }
 */
export type DeepEquals<T, U> = IsDeepEqual<T, U> extends true ? T : never
