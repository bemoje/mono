---
'linkedin-resume': patch
---

- A role without a location no longer takes the next role's title, or its own description, for one. Scrape again to get this.
- A sentence that ends like a file name ('see report.pdf') stays in the description. An attachment with a title is rendered with it, and its other text as the new `description` of the media link; an image inside a link leads where the link does. Scrape again to get this.
- A month is no longer shown as the one before it west of UTC.
- The media links of a company stay when one of its roles is ignored: each role now holds them in `companyMediaLinks`. Scrape again to get this.
- A social URL without a scheme gets `https://`, and one that is no web address is left out.
