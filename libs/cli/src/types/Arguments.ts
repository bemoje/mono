/**
 * The values that a command gets for its arguments, in the order they were declared. An argument that was not typed and
 * has no default is undefined.
 */
export type Arguments = (undefined | string | string[])[]
