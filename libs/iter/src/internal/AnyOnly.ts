/**
 * `T` when it is `any`, else `never`: the parameter of a first overload for an `any`, which would else be taken for a
 * plain object.
 */
export type AnyOnly<T> = 0 extends 1 & T ? T : never
