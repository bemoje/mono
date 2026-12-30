import type { AbstractConstructor } from 'type-fest'
import type { ObjectKey } from '@bemoje/types/ObjectKey'

/**
 * The name of a static of a class, but `'prototype'`: a number key as its string, no symbol key. A static that the class
 * inherits is there too, and a private or protected one is not, as a type tells neither.
 */
export type StaticClassKeyof<T extends AbstractConstructor<unknown>> = Exclude<ObjectKey<T>, 'prototype'>
