---
'@bemoje/devkit': patch
---

`fix-missing-dependencies` adds a lib of the repo that a lib imports to its `dependencies` (`workspace:^`), and moves it there from `devDependencies`: a lib no longer carries a copy of the libs it uses. An app still gets it as a devDependency, because it bundles it.
