import type { Page } from 'puppeteer'

/**
 * Injects shared DOM helper functions into the browser page context.
 * Call once per page, after navigation, before any page.evaluate that needs them.
 */
export async function injectBrowserHelpers(page: Page): Promise<void> {
  await page.evaluate(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(globalThis as any).__getTextWithBreaks = (el: Element): string => {
      let text = ''
      for (const node of el.childNodes) {
        if (node.nodeType === Node.TEXT_NODE) {
          text += node.textContent
        } else if (node.nodeName === 'BR') {
          text += '\n'
        } else {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          text += (globalThis as any).__getTextWithBreaks(node as Element)
        }
      }
      return text.trim()
    }
    const findVisibleSpans = (el: Element): Element[] => {
      return Array.from(el.querySelectorAll('span')).filter((span) => {
        return !span.className.includes('visually-hidden') && span.hasAttribute('aria-hidden')
      })
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(globalThis as any).__getVisibleSpans = (el: Element): string[] => {
      return findVisibleSpans(el).map((span) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return (globalThis as any).__getTextWithBreaks(span)
      })
    }

    /**
     * Extracts media items (images, external links) from a LinkedIn detail list item.
     * Returns the media links and the texts of the visible spans that are not of an attachment or a noise label. The
     * entry's first text is its name, never an attachment's.
     *
     * Convention: the first <img> in a <li> is the entity logo and is skipped.
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(globalThis as any).__extractMedia = (
      li: Element
    ): { mediaLinks: { title: string; url: string }[]; contentTexts: string[] } => {
      const FILENAME_RE = /\.(jpe?g|png|gif|webp|svg|bmp|tiff?|pdf|doc|docx|pptx?|xlsx?|mp[34])$/i
      const mediaLinks: { title: string; url: string }[] = []

      // --- Collect non-logo images ---
      const allImgs = Array.from(li.querySelectorAll('img')) as HTMLImageElement[]
      const logoImg = allImgs[0] // first image is the entity/company logo
      const mediaImgs = allImgs.filter((img) => {
        return img !== logoImg && img.src
      })

      // --- Collect filename-matching visible spans ---
      const filenameSpans = Array.from(li.querySelectorAll('span[aria-hidden="true"]')).filter((span) => {
        return FILENAME_RE.test((span.textContent || '').trim())
      })

      // The file name of an image is the one in the smallest block around it that has any, when the block holds no
      // other image or file name and both are of one list item: a title is better left out than given to the wrong URL
      const findFilename = (img: Element): string => {
        // the image is inside the li, so each parent up to it exists
        let block = img.parentElement!
        const isInBlock = (el: Element): boolean => {
          return block.contains(el)
        }
        while (block !== li && !filenameSpans.some(isInBlock)) {
          block = block.parentElement!
        }
        const [span, ...otherSpans] = filenameSpans.filter(isInBlock)
        const isPair = span && !otherSpans.length && mediaImgs.filter(isInBlock).length === 1
        return isPair && span.closest('li') === img.closest('li') ? span.textContent!.trim() : ''
      }

      for (const img of mediaImgs) {
        mediaLinks.push({ title: findFilename(img), url: img.src })
      }

      // --- Collect external / redirect links that are not image wrappers ---
      const attachmentLinks: Element[] = []
      for (const a of li.querySelectorAll('a[href]')) {
        const href = a.getAttribute('href') ?? ''
        const isRedirect = href.includes('/redirect')
        const isExternal = href.startsWith('http') && !href.includes('linkedin.com')
        if (!isRedirect && !isExternal) {
          continue
        }
        if (a.querySelector('img') && a.querySelector('img') !== logoImg) {
          continue
        }

        let url = href
        try {
          const u = new URL(href, location.origin)
          const redir = u.searchParams.get('url')
          if (redir) {
            url = redir
          }
        } catch {
          /* ignore malformed URLs */
        }
        const titleEl = a.querySelector('span[aria-hidden="true"]')
        const title = titleEl ? titleEl.textContent!.trim() : (a.textContent || '').trim()
        mediaLinks.push({ title, url })
        // a link around the logo is the entity's own, not an attachment
        if (!logoImg || !a.contains(logoImg)) {
          attachmentLinks.push(a)
        }
      }

      // An attachment's element is its list item when that begins with it, or else its link or the file name alone.
      // A list item with a list of its own is a role, not an attachment
      const findAttachmentElement = (attachment: Element): Element => {
        // the attachment is inside the entry, which is a list item
        const item = attachment.closest('li')!
        const isAfterText = findVisibleSpans(item).some((span) => {
          return attachment.compareDocumentPosition(span) & Node.DOCUMENT_POSITION_PRECEDING
        })
        const isOwnItem = item !== li && !item.querySelector('ul') && !isAfterText
        return isOwnItem ? item : (attachment.closest('a') ?? attachment)
      }
      const attachmentElements = [...mediaImgs, ...filenameSpans, ...attachmentLinks].map(findAttachmentElement)

      const contentTexts: string[] = findVisibleSpans(li)
        .filter((span, index) => {
          const isOfAttachment = attachmentElements.some((element) => {
            return element.contains(span)
          })
          return index === 0 || !isOfAttachment
        })
        .map((span) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          return (globalThis as any).__getTextWithBreaks(span)
        })
        .filter((text: string) => {
          return text !== 'Other contributors'
        })

      return { mediaLinks, contentTexts }
    }
  })
}
