---
'@bemoje/devkit': patch
---

`dk run` plans a run in about a third of the time: `dk run precommit --plan` took 14 s in this repo and takes 5 s. To test a glob of a task against one of its files, the path was resolved against the root and made relative again, for every glob and every file. A path that is in the form the runner keeps already is now taken as it is. What is planned and run is unchanged.

A task with more files than fit on one command line finds the folders to give in their place in milliseconds: with a thousand folders it took over half a second.
