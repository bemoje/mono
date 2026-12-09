/**
 * `T` with the options of `W` in place of its own: each `never`, so that no call compiles with it, also through a
 * variable, and marked deprecated, so that an editor strikes it out where it lists the options. For each type of a
 * union, as execa's options are one. `Omit` alone would let them through: the functions are generic over their
 * options, which are not checked for excess properties.
 */
export type Without<T, W> = T extends unknown ? Omit<T, keyof W> & W : never
