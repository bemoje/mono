import type { RankOf } from './RankOf'
import type { SortOrder } from './SortOrder'
import type { Sortable } from './Sortable'

/**
 * The names of the properties of a value that hold what is asked for. `NoInfer`: the type of the value comes from the
 * collection, never from a name.
 */
type PropertyOf<Value, Held> = NamesOf<NoInfer<Value>, keyof NoInfer<Value>, Held>
type NamesOf<Value, Name extends keyof Value, Held> = Name extends unknown
  ? Value[Name] extends Held
    ? Name
    : never
  : never

/** What gives the rank of a value: a selector, or the name of a property of the value. */
type By<Args extends unknown[], Rank, IsAwaited> =
  ((...args: Args) => Given<Rank, IsAwaited>) | PropertyOf<Args[0], Given<Rank, IsAwaited>>
type Given<Rank, IsAwaited> = IsAwaited extends true ? Rank | PromiseLike<Rank> : Rank

/** A key with an order, for each method: its `by` gives what that method compares. */
type Ordered<Args extends unknown[], Order, IsAwaited> = Order extends unknown
  ? { by: By<Args, RankOf<Order>, IsAwaited> } & Order
  : never

/**
 * One key of `sortBy`: a selector, or the name of a property of the value ('name' is `(value) => value.name`), alone
 * or as `by` with how its ranks are ordered (`SortOrder`). A number, a bigint or a Date needs `numeric`. The name of a
 * property needs a value whose type is known: in a function that is generic in it, use a selector. `IsAwaited`: what the
 * key gives may be a promise, as for `sortBy.asyncIterable`.
 */
export type SortKey<Args extends unknown[], IsAwaited extends boolean = false> =
  By<Args, Sortable, IsAwaited> | Ordered<Args, SortOrder, IsAwaited>
