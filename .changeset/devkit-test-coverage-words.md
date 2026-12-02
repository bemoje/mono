---
'@bemoje/devkit': minor
---

`test-coverage` hands every word after it to vitest as it is, options and files alike: `devkit test-coverage --reporter=verbose libs/regex`. A default of the run (`--reporter=dot`, `--silent=passed-only`) is left out when the words give that option themselves. New command `test-coverage-watch`: the same in a watch session, where a change runs only the tests it affects. What a passing test writes to the console is no longer shown in either.
