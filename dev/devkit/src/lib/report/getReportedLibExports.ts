import { getLibsExports } from '../../repo/exports/getLibsExports'

/** The exports of every lib, each with its kind, by the lib. */
export function getReportedLibExports(): Record<string, { name: string; kind: string }[]> {
  return Object.fromEntries(
    [...getLibsExports()].map(([lib, exports]) => {
      return [
        lib,
        exports.map(({ name, kind }) => {
          return { name, kind }
        }),
      ]
    })
  )
}
