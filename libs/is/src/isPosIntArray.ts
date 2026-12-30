import { IsArrayWhereEach } from './IsArrayWhereEach'
import { isPositiveInteger } from './isPositiveInteger'

/**
 * Determine whether the input is a positive (including zero) integer array.
 */
export const isPosIntArray = IsArrayWhereEach([isPositiveInteger])
