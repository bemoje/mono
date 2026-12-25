import type { Sortable } from './Sortable'

/**
 * What a selector gives for the method of an order (`SortOrder`): a number, bigint or Date when `numeric`, a string
 * when `natural` or with a `locale`, and with no method anything that has a string.
 */
export type RankOf<Order> = Order extends { numeric: true }
  ? number | bigint | Date
  : Order extends { natural?: false; locale?: false; [option: string]: unknown }
    ? Sortable
    : string
