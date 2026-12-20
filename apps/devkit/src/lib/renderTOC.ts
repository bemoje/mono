const FENCE_LINE = /^ {0,3}(`{3,}|~{3,})(.*)$/

/** The table of contents, from the headings of the README outside fenced code blocks, each without the tags of a part in it. */
export function renderTOC(readmeMarkdown: string): string {
  return findHeadingLines(readmeMarkdown.replaceAll(/<!--.*?-->/g, ''))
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

function findHeadingLines(markdown: string): string[] {
  let openFence: string | undefined
  const headingLines: string[] = []
  for (const line of markdown.split('\n')) {
    if (openFence) {
      openFence = closesFence(line, openFence) ? undefined : openFence
    } else {
      openFence = findFenceOpened(line)
      if (!openFence && /^#+ /.test(line)) {
        headingLines.push(line)
      }
    }
  }
  return headingLines
}

function findFenceOpened(line: string): string | undefined {
  const [, fence, info] = line.match(FENCE_LINE) ?? []
  const isBacktickInInfo = fence?.startsWith('`') && info.includes('`')
  return fence && !isBacktickInInfo ? fence : undefined
}

function closesFence(line: string, openFence: string): boolean {
  const [, fence, info] = line.match(FENCE_LINE) ?? []
  return fence?.[0] === openFence[0] && fence.length >= openFence.length && info.trim() === ''
}
