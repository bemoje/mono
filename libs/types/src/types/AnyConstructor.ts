import type { AnyFunction } from './AnyFunction'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyConstructor = (new (...args: any[]) => any) | AnyFunction
