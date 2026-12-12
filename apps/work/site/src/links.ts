/** Where a commit and a file are opened, and copying text. */
import type { SiteData } from '../../src/server/siteData'

/** A commit on GitHub; none when the origin is not there. */
export function commitUrl(site: SiteData, sha: string): string | undefined {
  return site.repo ? `https://github.com/${site.repo}/commit/${sha}` : undefined
}

/** A path from the main checkout, as a link that opens the file in VS Code. */
export function fileUrl(site: SiteData, path: string): string {
  return `vscode://file/${encodeURI(`${site.root}/${path}`)}`
}

export async function copyText(text: string): Promise<void> {
  await navigator.clipboard.writeText(text)
}

/** The name a click on a link made by the server stands for (`a[data-ref]` in text made from Markdown), and no other. */
export function refOf(event: Event): string | undefined {
  const link = event.target instanceof Element ? event.target.closest('a[data-ref]') : null
  return link?.getAttribute('data-ref') ?? undefined
}
