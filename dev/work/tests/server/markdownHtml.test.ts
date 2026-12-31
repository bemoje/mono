import { describe } from 'vitest'
import { expect } from 'vitest'
import { it } from 'vitest'
import { markdownHtml } from '../../src/server/markdownHtml'

describe(markdownHtml.name, () => {
  it('should let no HTML of the text through, make a link only of a web address, and fetch no image', () => {
    const text = [
      '<script>alert(1)</script> <img src=x onerror=alert(1)>',
      '[web](https://example.com/a) [run](javascript:alert(1)) [file](file:///c/x) [near](../x.md)',
      '[mail](mailto:a@example.com) <ftp://example.com>',
      '![a chart](https://example.com/chart.png)',
    ].join('\n\n')

    const html = markdownHtml(text, new Map())

    expect(html).not.toMatch(/<(script|img)/)
    expect(html).toContain('&lt;script&gt;')
    expect(html.match(/href="[^"]*"/g)).toEqual(['href="https://example.com/a"'])
    expect(html).toContain('[image: a chart]')
    expect(html).not.toContain('chart.png')
  })
})
