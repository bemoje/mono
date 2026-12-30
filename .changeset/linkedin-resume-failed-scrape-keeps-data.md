---
'linkedin-resume': patch
---

- A part that fails to scrape, or that the page does not show or lists nothing in, keeps what an earlier run read. The other parts are still scraped, and a failure ends the run with an error that names the failed parts.
- A social profile without a URL or a network is not rendered, and an entry with no name or no dates renders without an error or a made-up "Present".
- The media links of a company with several roles are in `companyMediaLinks` of its first role in `resume.json`, not repeated on every role.
- The README names the config keys and command line options the app has.
