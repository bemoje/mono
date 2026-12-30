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
     * Returns the media links, the texts of the visible spans that no media link shows and that are not a noise label,
     * and the texts that the page greys out, as it does dates and locations. The entry's first text is its name, never
     * an attachment's.
     *
     * Convention: the first <img> in a <li> is the entity logo and is skipped.
     */
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ;(globalThis as any).__extractMedia = (
      li: Element
    ): {
      mediaLinks: { title: string; url: string; description?: string }[]
      contentTexts: string[]
      mutedTexts: string[]
    } => {
      const FILENAME_RE = /\.(jpe?g|png|gif|webp|svg|bmp|tiff?|pdf|doc|docx|pptx?|xlsx?|mp[34])$/i
      const mediaLinks: { title: string; url: string; description?: string }[] = []
      const shownInLinks = new Set<Element>()
      const getText = (span: Element): string => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        return (globalThis as any).__getTextWithBreaks(span)
      }
      const isLabel = (text: string): boolean => {
        return text === 'Other contributors'
      }

      // --- Collect non-logo images ---
      const allImgs = Array.from(li.querySelectorAll('img')) as HTMLImageElement[]
      const logoImg = allImgs[0] // first image is the entity/company logo
      const mediaImgs = allImgs.filter((img) => {
        return img !== logoImg && img.src
      })

      // Where a link out of LinkedIn leads; nothing for a link within it
      const findTarget = (a: Element): string | undefined => {
        const href = a.getAttribute('href') ?? ''
        const isRedirect = href.includes('/redirect')
        const isExternal = href.startsWith('http') && !href.includes('linkedin.com')
        if (!isRedirect && !isExternal) {
          return undefined
        }
        try {
          return new URL(href, location.origin).searchParams.get('url') || href
        } catch {
          return href
        }
      }

      // --- Collect external / redirect links that are not image wrappers ---
      const textLinks = Array.from(li.querySelectorAll('a[href]')).filter((a) => {
        const img = a.querySelector('img')
        return findTarget(a) !== undefined && (!img || img === logoImg)
      })

      // An attachment's element is its list item when that begins with it, or else its link or the image alone.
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

      // Without an element of its own, an image's file name is the first text after it
      const isNextText = (img: Element, span: Element): boolean => {
        const next = findVisibleSpans(img.closest('li')!).find((other) => {
          return img.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING
        })
        return next === span
      }
      const filenameSpans = findVisibleSpans(li).filter((span) => {
        const isFilename = FILENAME_RE.test((span.textContent || '').trim())
        return (
          isFilename &&
          mediaImgs.some((img) => {
            return findAttachmentElement(img).contains(span) || isNextText(img, span)
          })
        )
      })

      // The file name of an image is the one in the smallest block around it that has any, when the block holds no
      // other image or file name and both are of one list item: a title is better left out than given to the wrong URL
      const findFilename = (img: Element): Element | undefined => {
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
        return isPair && span.closest('li') === img.closest('li') ? span : undefined
      }

      // The texts of an image's own element title it, unless that holds another image, or a link that they are of
      const findImageTexts = (img: Element): Element[] => {
        const element = findAttachmentElement(img)
        const isOfThisImage =
          mediaImgs.filter((other) => {
            return element.contains(other)
          }).length === 1 &&
          !textLinks.some((a) => {
            return element.contains(a)
          })
        const texts = isOfThisImage ? findVisibleSpans(element) : []
        const filename = findFilename(img)
        return texts.length || !filename ? texts : [filename]
      }

      const findLinkTexts = (link: Element): Element[] => {
        // a link around the logo is the entity's own, not an attachment
        if (logoImg && link.contains(logoImg)) {
          return []
        }
        return findVisibleSpans(findAttachmentElement(link)).filter((span) => {
          return !textLinks.some((other) => {
            return other !== link && other.contains(span)
          })
        })
      }

      // The first text is the title and the rest its description
      const addMediaLink = (url: string, texts: Element[], fallbackTitle: string): void => {
        const [titleSpan, ...otherSpans] = texts
        for (const span of texts) {
          shownInLinks.add(span)
        }
        const title = (titleSpan?.textContent ?? fallbackTitle).trim()
        const description = otherSpans
          .map(getText)
          .filter((text) => {
            return text && !isLabel(text)
          })
          .join(' ')
        mediaLinks.push(description ? { title, url, description } : { title, url })
      }

      for (const img of mediaImgs) {
        const link = img.closest('a')
        addMediaLink((link && findTarget(link)) ?? img.src, findImageTexts(img), '')
      }
      for (const a of textLinks) {
        const titleEl = a.querySelector('span[aria-hidden="true"]') ?? a
        addMediaLink(findTarget(a)!, findLinkTexts(a), titleEl.textContent || '')
      }

      const spans = findVisibleSpans(li)
      const contentTexts = spans
        .filter((span, index) => {
          return index === 0 || !shownInLinks.has(span)
        })
        .map(getText)
        .filter((text) => {
          return !isLabel(text)
        })
      const mutedTexts = spans
        .filter((span) => {
          return span.parentElement?.className.includes('t-black--light')
        })
        .map(getText)

      return { mediaLinks, contentTexts, mutedTexts }
    }
  })
}
