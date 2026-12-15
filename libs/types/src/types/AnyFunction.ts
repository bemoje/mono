import type { Constructor } from 'type-fest'
import type { TFunction } from './TFunction'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyFunction<Ret = any, Args extends any[] = any[]> = Constructor<Ret, Args> | TFunction<Ret, Args>
