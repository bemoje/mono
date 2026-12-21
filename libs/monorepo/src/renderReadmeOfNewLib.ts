import { readmePartTags } from './internal/readmePartTags'
import { renderLines } from './internal/renderLines'

/** The README.md of a new lib, with the two tags that the task readme writes the list of its exports between. */
export function renderReadmeOfNewLib(libraryName: string): string {
  return renderLines([`# ${libraryName}`, '', '## Exports', '', ...readmePartTags('EXPORTS')])
}
