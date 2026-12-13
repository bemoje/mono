import type { Ref } from 'vue'
/** Where a commit and a file are opened, copying text, and what a click on a link in a text does. */
import type { SiteData } from '../../src/server/siteData'
import { jumpTo } from './viewState'
import { ref } from 'vue'

const COPIED_MS = 1500

/** A commit on GitHub; none when the origin is not there. */
export function commitUrl(site: SiteData, sha: string): string | undefined {
  return site.repo ? `https://github.com/${site.repo}/commit/${sha}` : undefined
}

/** A path from the main checkout, as a link that opens the file in VS Code. */
export function fileUrl(site: SiteData, path: string): string {
  return `vscode://file/${encodeURI(`${site.root}/${path}`)}`
}

/** Copies text; `copied` holds it for a moment afterwards, so its button can say so. */
export function useCopy(): { copied: Ref<string>; copy: (text: string) => Promise<void> } {
  const copied = ref('')
  return {
    copied,
    async copy(text) {
      await navigator.clipboard.writeText(text)
      copied.value = text
      setTimeout(() => {
        copied.value = ''
      }, COPIED_MS)
    },
  }
}

/**
 * A click in a text the server made from Markdown: a name it made a link of (`a[data-ref]`) jumps to its row, any
 * other link opens in a new tab and cannot reach back to this page.
 */
export function followTextLink(event: MouseEvent): void {
  const link = event.target instanceof Element ? event.target.closest('a') : null
  if (!link) {
    return
  }
  event.preventDefault()
  event.stopPropagation()
  const name = link.getAttribute('data-ref')
  if (name) {
    jumpTo(name)
  } else if (link.href) {
    window.open(link.href, '_blank', 'noopener')
  }
}
