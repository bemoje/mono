/** The table of contents, from the headings of the README, each without the tags of a part in it. */
export function renderTOC(readmeMarkdown: string): string {
  return readmeMarkdown
    .replaceAll(/\n```\w+\n[^`]+\n```\n/gs, '\n')
    .replaceAll(/<!--.*?-->/g, '')
    .split('\n')
    .filter((line) => {
      return /^#+ /.test(line)
    })
    .map((line) => {
      const level = line.match(/^#+/)![0].length
      const indent = '  '.repeat(level - 1)
      const title = line.replace(/^#+ /, '').trim()
      const id = line
        .replace(/^#+ /, '')
        .toLowerCase()
        .replaceAll(' ', '-')
        .replaceAll(/[^\da-z-]/gi, '')
      return `${indent}- [${title}](#${id})`
    })
    .join('\n')
}
