import { renderColumns } from './renderColumns'

/** The text of the tags of files, one line a file. */
export function renderTagsOfFiles(byFile: Readonly<Record<string, readonly string[]>>): string {
  return renderColumns(
    Object.entries(byFile).map(([file, names]) => {
      return [file, names.join(' ') || '(no tag)']
    }),
    { indent: '' }
  ).join('\n')
}
