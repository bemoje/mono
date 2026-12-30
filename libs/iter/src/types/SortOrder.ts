/**
 * How the ranks of a sort key are ordered. With no method, by their strings, as `Array.prototype.toSorted` does
 * with no comparator: not for numbers, bigints and Dates. Numeric: those by value. For ranks that are strings:
 * natural orders a run of digits by its value ('file2' before 'file10'), and locale compares as that locale does
 * (`true`: the one of the machine). Descending turns the order around.
 */
export type SortOrder =
  | { descending?: boolean; numeric?: false; natural?: false; locale?: false }
  | { descending?: boolean; numeric: true; natural?: false; locale?: false }
  | { descending?: boolean; numeric?: false; natural?: boolean; locale?: boolean | string }
