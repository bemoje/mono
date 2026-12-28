/**
 * How the ranks of a key of `sortBy` are ordered. With no method, by their strings, as `toSorted` does with no
 * comparator: not for numbers, bigints and Dates. `numeric`: those by value. For ranks that are strings: `natural`
 * orders a run of digits by its value ('file2' before 'file10'), and `locale` compares as that locale does (`true`: the
 * one of the machine). `descending` turns the order around.
 */
export type SortOrder =
  | { descending?: boolean; numeric?: false; natural?: false; locale?: false }
  | { descending?: boolean; numeric: true; natural?: false; locale?: false }
  | { descending?: boolean; numeric?: false; natural?: boolean; locale?: boolean | string }
