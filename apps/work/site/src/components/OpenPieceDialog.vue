<script setup lang="ts">
import ConsoleDialog from './ConsoleDialog.vue'
import { OPEN_PIECE_DRAFT } from '../stores/draftState'
import WriteBanner from './WriteBanner.vue'
import { computed } from 'vue'
import { drafts } from '../stores/draftState'
import { connectionLost } from '../stores/siteData'
import { onBeforeUnmount } from 'vue'
import { refusals } from '../stores/writeState'
import { sendWrite } from '../stores/writeState'
import { writeUnderWay } from '../stores/writeState'
import { siteFacts } from '../stores/siteData'
import { useKeys } from '../composables/useKeys'

/**
 * Opening a piece of work (`n`), in the console's dialog: its title, and the next number it gets (not kept for it:
 * another opened first takes it). Its papers are made in its folder. The title is a draft kept for the session;
 * Esc closes and keeps it, Cancel drops it. Only Ctrl Enter sends, through `writeState`.
 */
const emit = defineEmits<{ close: [] }>()

const NAME = OPEN_PIECE_DRAFT

const title = computed({
  get: () => {
    return drafts[NAME] ?? ''
  },
  set: (typed: string) => {
    if (typed) {
      drafts[NAME] = typed
    } else {
      delete drafts[NAME]
    }
  },
})

const handle = computed(() => {
  return `w-${siteFacts.value?.nextPieceNumber ?? ''}`
})

const refusal = computed(() => {
  return refusals[NAME]
})

const isBusy = computed(() => {
  return writeUnderWay.value?.name === NAME
})

const canSend = computed(() => {
  return Boolean(title.value.trim()) && !writeUnderWay.value && !connectionLost.value
})

function close(): void {
  delete refusals[NAME]
  emit('close')
}

function discard(): void {
  delete drafts[NAME]
  close()
}

async function submit(): Promise<void> {
  const target = { name: NAME, label: handle.value, kind: 'open' } as const
  if (await sendWrite(target, { path: '/api/work/open', body: { title: title.value.trim() } })) {
    delete drafts[NAME]
    close()
  }
}

useKeys('overlay', {
  send: () => {
    if (!canSend.value) {
      return false
    }
    void submit()
    return true
  },
})

onBeforeUnmount(() => {
  delete refusals[NAME]
})
</script>

<template>
  <ConsoleDialog class="ask" labelled-by="open-title" @close="close">
    <div class="ph">
      <b id="open-title">Open a piece</b>
      <span class="meta">it gets the next number, {{ handle }}, unless another is opened first</span>
      <span class="kbd push">Esc</span>
    </div>
    <div class="pb form">
      <WriteBanner :refusal="refusal" kept="Your title is kept." @dismiss="delete refusals[NAME]" />
      <label class="col">
        <span class="lab">Title</span>
        <input
          v-model="title"
          class="in"
          autofocus
          autocomplete="off"
          :readonly="Boolean(writeUnderWay)"
          aria-describedby="open-help" />
      </label>
      <p id="open-help" class="meta">
        Its folder is made under .work/, and its handle is made of its number and this title and never changes. Its
        design and plan are made in that folder.
      </p>
    </div>
    <div class="pf">
      <button class="btn pri" type="button" :disabled="!canSend" @click="submit">
        {{ isBusy ? 'Opening' : `Open ${handle}` }} <span class="kbd">Ctrl Enter</span>
      </button>
      <button
        class="btn gh"
        type="button"
        :disabled="Boolean(writeUnderWay)"
        title="Close it and drop the title"
        @click="discard">
        Cancel
      </button>
    </div>
  </ConsoleDialog>
</template>
