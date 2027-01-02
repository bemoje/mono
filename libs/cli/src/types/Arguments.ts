import type { Argument } from './Argument'

/**
 * The values that a command gets for its arguments, in the order they were declared. An argument that was not typed and
 * has no default is undefined.
 *
 * An {@link Argument} is what a command declares, and not one of these values.
 */
export type Arguments = (undefined | string | string[])[]
