---
description: I answered questions or did other things on the site (yarn work serve). Take them in and act on them.
---

The owner acted on the site and sends this so the session learns of it. The prompt hook has put what they did into this message's context, under "The owner did this on the site since you were last told".

1. Take every line of that list as said by the owner here: an answer to `Q<n>` is the owner's answer, a recorded event is the owner's word, an opened or closed work and a law change are done.
2. No such list in the context (the hook told it on an earlier message, or failed): read the last events written by the owner, and take those newer than what you already acted on:

   ```
   node -e "const {DatabaseSync}=require('node:sqlite');const db=new DatabaseSync('.work/work.db',{readOnly:true});for(const r of db.prepare('select body from events order by seq desc limit 60').all()){const e=JSON.parse(r.body);if(e.by==='owner')console.log(JSON.stringify(e))}"
   ```

   An answer names its question by the id of its event: look the question up the same way when its text is not in the context.

3. Act on each, in the same turn:
   - An answer that a subtask or an agent waited on: start that subtask, or pass the answer to the running agent it concerns. Sub agents are never told by the hook.
   - An answer that goes against your pick: follow the answer, and say in one line what changes because of it.
   - An answer you cannot act on because it is unclear, or it contradicts an earlier decision of the owner: ask, as a new `Q<n>`.
   - A Start of something left open: open a work of it with `yarn work open --from <its id>` ([/work](work.md) step 3); once it is done, settle what was left open.
   - Something lasting (a decision, a new way of working): a `decision` event when the owner's own event does not already say it. A rule is only made when the owner says so.
4. Reply with one line per thing the owner did: what it was, and what you did with it. Nothing else, unless something needs the owner.
