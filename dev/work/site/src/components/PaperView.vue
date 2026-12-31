<script setup lang="ts">
import KeyCap from './KeyCap.vue'
import PaperText from './PaperText.vue'
import type { SitePaper } from '../../../src/server/siteTypes'
import type { SitePaperText } from '../../../src/server/siteTypes'
import { fetchPaper } from '../api/siteApi'
import { shallowRef } from 'vue'
import { useLoaded } from '../composables/useLoaded'
import { watch } from 'vue'

// One paper, rendered: read as this is shown, and again when its size changes.
// Mounted anew for another paper.
const props = defineProps<{ paper: SitePaper }>()
const emit = defineEmits<{ close: [] }>()

const { loaded, load } = useLoaded<SitePaperText>()
// Kept while it is read again, so that the page does not jump
const read = shallowRef<SitePaperText>()

watch(
  () => {
    return props.paper.bytes
  },
  () => {
    if (!props.paper.unreadable) {
      load((signal) => {
        return fetchPaper(props.paper.path, signal)
      })
    }
  },
  { immediate: true }
)

watch(loaded, (now) => {
  if (now.state === 'ready') {
    read.value = now.value
  }
})
</script>

<template>
  <section id="paper-view" class="card paper-view" tabindex="-1" :aria-label="paper.name">
    <div class="row">
      <b class="mono">{{ paper.name }}</b>
      <button class="btn small push" type="button" @click="emit('close')">
        Close <KeyCap scope="everywhere" action="close" />
      </button>
    </div>
    <p v-if="paper.unreadable" class="meta">It {{ paper.unreadable }}.</p>
    <p v-else-if="loaded.state === 'failed'" class="c-err">It is not read: {{ loaded.said }}.</p>
    <p v-else-if="!read" class="meta">Loading.</p>
    <PaperText v-else :html="read.html" />
  </section>
</template>
