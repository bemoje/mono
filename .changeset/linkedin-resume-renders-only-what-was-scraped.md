---
'linkedin-resume': patch
---

- With no whole scraped profile, `--render` now says there is nothing to render and exits with an error, and a failed profile scrape keeps the earlier one.
- A media file name is the title of the image it stands with on the page, not of the one at the same position. A link without a URL is no longer scraped, and one without a URL or a title is not rendered.
- A country goes in `basics.location.countryCode`, as its name, also in a location of one or two parts.
