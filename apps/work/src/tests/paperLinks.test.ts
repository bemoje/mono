import { describe } from 'vitest'
import { it } from 'vitest'

describe('paperLinks', () => {
  it.todo(
    'safeHtml > should keep the tags Markdown makes and drop a script, a style, an iframe and what is in them'
  )
  it.todo('safeHtml > should make an image its alt text, and "no description" when it has none')
  it.todo('safeHtml > should remove the href of a javascript:, data: or relative link, and keep the text')
  it.todo('safeHtml > should open a web link in a new tab with rel "noopener noreferrer"')
  it.todo('safeHtml > should keep a name the server made a link of (data-ref) and drop any other data-ref')
  it.todo('safeHtml > should remove every attribute but the ones of the allowed tags, and the style attribute')
  it.todo('placeOfReference > should send Q21 to the Inbox, LAW-4 to Laws and w-12-slug to the piece w-12')
  it.todo('placeOfReference > should give nothing for a name that is no reference')
})
