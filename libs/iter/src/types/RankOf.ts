import type { Sortable } from './Sortable'

/**
 * What a selector gives for the method of an order (`SortOrder`): a number, bigint or Date when `numeric`, a string
 * when `natural` or with a `locale`, and with no method what its string orders (`Sortable`). `undefined` comes last by
 * each.
 */
export type RankOf<Order> = Order extends { numeric: true }
  ? number | bigint | Date | undefined
  : Order extends { natural?: false; locale?: false; [option: string]: unknown }
    ? Sortable
    : string | undefined
