<script setup lang="ts">
import ConsoleDialog from './ConsoleDialog.vue'
import KeyCap from './KeyCap.vue'
import { OPEN_PIECE_DRAFT } from '../stores/draftState'
import WriteBanner from './WriteBanner.vue'
import { computed } from 'vue'
import { connectionLost } from '../stores/siteData'
import { dismissRefusal } from '../stores/writeState'
import { isAnyWriteUnderWay } from '../stores/writeState'
import { isWriteUnderWay } from '../stores/writeState'
import { onBeforeUnmount } from 'vue'
import { placeOfPiece } from '../utils/pieceNames'
import { refusals } from '../stores/writeState'
import { sendWrite } from '../stores/writeState'
import { siteFacts } from '../stores/siteData'
import { useDraftText } from '../composables/useDraftText'
import { useKeys } from '../composables/useKeys'

/**
 * Opening a piece of work (`n`), in the console's dialog: its title, and the next number it gets (not kept for it:
 * another opened first takes it). Its papers are made in its folder. The title is a draft kept for the session;
 * Esc closes and keeps it, Cancel drops it. Only Ctrl Enter sends, through `writeState`. Its draft key also names its
 * write and its refusal.
 */
const emit = defineEmits<{ close: [] }>()

const title = useDraftText(OPEN_PIECE_DRAFT)

/** `w-13`: the name the piece gets, unless another is opened first; `w-` until the data comes. */
const nextPieceName = computed(() => {
  return siteFacts.value ? placeOfPiece(siteFacts.value.nextPieceNumber) : 'w-'
})

const refusal = computed(() => {
  return refusals[OPEN_PIECE_DRAFT]
})

const canSend = computed(() => {
  return Boolean(title.value.trim()) && !isAnyWriteUnderWay.value && !connectionLost.value
})

/** Closes the dialog, and drops its refusal: the title stays. */
function closeDialog(): void {
  dismissRefusal(OPEN_PIECE_DRAFT)
  emit('close')
}

/** Esc, as in every form: it waits while the write is under way, dismisses a refusal first, then closes. */
function dismissOrClose(): void {
  if (isWriteUnderWay(OPEN_PIECE_DRAFT)) {
    return
  }
  if (refusal.value) {
    dismissRefusal(OPEN_PIECE_DRAFT)
    return
  }
  closeDialog()
}

function discardAndClose(): void {
  title.value = ''
  closeDialog()
}

async function sendOpenPiece(): Promise<void> {
  const target = { name: OPEN_PIECE_DRAFT, label: nextPieceName.value, kind: 'open' } as const
  if (await sendWrite(target, { path: '/api/work/open', body: { title: title.value.trim() } })) {
    title.value = ''
    closeDialog()
  }
}

useKeys('overlay', {
  send: () => {
    if (!canSend.value) {
      return false
    }
    void sendOpenPiece()
    return true
  },
})

onBeforeUnmount(() => {
  dismissRefusal(OPEN_PIECE_DRAFT)
})
</script>

<template>
  <ConsoleDialog class="ask" labelled-by="open-title" @close="dismissOrClose">
    <div class="ph">
      <b id="open-title">Open a piece</b>
      <span class="meta">it gets the next number, {{ nextPieceName }}, unless another is opened first</span>
      <KeyCap class="push" scope="overlay" action="close" />
    </div>
    <div class="pb form">
      <WriteBanner :refusal="refusal" kept="Your title is kept." @dismiss="dismissRefusal(OPEN_PIECE_DRAFT)" />
      <label class="col">
        <span class="lab">Title</span>
        <input
          v-model="title"
          class="in"
          autofocus
          autocomplete="off"
          :readonly="isAnyWriteUnderWay"
          aria-describedby="open-help" />
      </label>
      <p id="open-help" class="meta">
        Its folder is made under .work/, and its handle is made of its number and this title and never changes. Its
        design and plan are made in that folder.
      </p>
    </div>
    <div class="pf">
      <button class="btn pri" type="button" :disabled="!canSend" @click="sendOpenPiece">
        {{ isWriteUnderWay(OPEN_PIECE_DRAFT) ? 'Opening' : `Open ${nextPieceName}` }}
        <KeyCap scope="overlay" action="send" />
      </button>
      <button
        class="btn gh"
        type="button"
        :disabled="isAnyWriteUnderWay"
        title="Close it and drop the title"
        @click="discardAndClose">
        Cancel
      </button>
    </div>
  </ConsoleDialog>
</template>
