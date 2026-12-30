/** A row of a report: it has every column of its report; null where there is nothing to say. */
export type ReportRow = Readonly<Record<string, string | number | boolean | null>>
