<script setup lang="ts">
import KeyCap from './KeyCap.vue'
import PaperText from './PaperText.vue'
import type { SitePaper } from '../../../src/server/siteFacts'
import type { SitePaperText } from '../../../src/server/siteFacts'
import { copied } from '../stores/piecePageState'
import { copyPath } from '../stores/piecePageState'
import { fetchPaper } from '../api/workApi'
import { useLoaded } from '../composables/useLoaded'
import { watch } from 'vue'

/**
 * A paper of the piece in the pane: its path and size, a button that copies the path, and its text, fetched when the
 * paper is shown. The page keys this by the paper's path, so another paper is another pane, and an answer that comes
 * late has nowhere to show.
 */
const props = defineProps<{ paper: SitePaper }>()

const KILOBYTE = 1024

const { loaded, load } = useLoaded<SitePaperText>()

function sizeOf(bytes: number): string {
  return bytes < KILOBYTE ? `${bytes} bytes` : `${Math.round(bytes / KILOBYTE)} KB`
}

/** Fetched when shown, and again when the file changed size: a paper an agent is writing. */
watch(
  () => {
    return props.paper.bytes
  },
  () => {
    load((signal) => {
      return fetchPaper(props.paper.path, signal)
    })
  },
  { immediate: true }
)
</script>

<template>
  <div class="ph">
    <span class="ref">paper</span>
    <span class="mono cut" :title="paper.path">{{ paper.path }}</span>
    <span v-if="paper.bytes !== undefined" class="meta push">{{ sizeOf(paper.bytes) }}</span>
    <button class="btn gh" type="button" @click="copyPath">
      {{ copied === paper.path ? 'Copied' : 'Copy path' }} <KeyCap scope="list" action="copy" />
    </button>
  </div>
  <div class="pb">
    <p v-if="loaded.state === 'loading'" class="meta" role="status">Loading the paper.</p>
    <div v-else-if="loaded.state === 'failed'" class="banner p-err" role="alert">
      <span> <b>The paper could not be read.</b> {{ loaded.said }} </span>
    </div>
    <template v-else-if="loaded.state === 'ready'">
      <p v-if="!loaded.value.text.trim()" class="meta">The paper is empty.</p>
      <PaperText v-else :html="loaded.value.html" />
    </template>
  </div>
</template>
