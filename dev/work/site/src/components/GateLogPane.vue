<script setup lang="ts">
import ConsoleDialog from './ConsoleDialog.vue'
import KeyCap from './KeyCap.vue'
import { computed } from 'vue'
import { followGateLog } from '../stores/gateLogState'
import { gateLines } from '../utils/gateLook'
import { gateLog } from '../stores/gateLogState'
import { gateLogFailure } from '../stores/gateLogState'
import { gateLogText } from '../stores/gateLogState'
import { hrefOfWorkOrTask } from '../stores/placeState'
import { nowMs } from '../stores/siteData'
import { nextTick } from 'vue'
import { onBeforeUnmount } from 'vue'
import { onMounted } from 'vue'
import { siteFacts } from '../stores/siteData'
import { useTemplateRef } from 'vue'
import { watch } from 'vue'
import { workOrTaskNameOf } from '../utils/workNames'
import { workOrTaskOfHandle } from '../utils/workNames'

// The heading says whose gate runs, or that none does; the text grows as the
// gate writes and follows its end unless the reader scrolled up. The server is
// asked only while this is mounted.
const emit = defineEmits<{ close: [] }>()

const NEAR_END_PX = 24
const shownText = useTemplateRef<HTMLElement>('shownText')
let stop: (() => void) | undefined

const log = computed(() => {
  return gateLog.value?.isFound ? gateLog.value : undefined
})

// The work it runs for, when the site knows it
const known = computed(() => {
  const handle = log.value?.handle
  return siteFacts.value ? workOrTaskOfHandle(siteFacts.value, handle) : undefined
})

// What runs now, or what failed last
const runLines = computed(() => {
  return siteFacts.value ? gateLines(siteFacts.value.gates, nowMs.value) : []
})

watch(
  gateLogText,
  async () => {
    const shown = shownText.value
    const isAtEnd = !shown || shown.scrollHeight - shown.scrollTop - shown.clientHeight <= NEAR_END_PX
    await nextTick()
    if (shown && isAtEnd) {
      shown.scrollTop = shown.scrollHeight
    }
  },
  { flush: 'pre' }
)

onMounted(() => {
  stop = followGateLog()
})

onBeforeUnmount(() => {
  stop?.()
})
</script>

<template>
  <ConsoleDialog class="gatelog" labelled-by="gatelog-title" @close="emit('close')">
    <div class="ph">
      <h2 id="gatelog-title" class="h1">Gate log</h2>
      <template v-if="log">
        <a v-if="known" class="mono" :href="hrefOfWorkOrTask(workOrTaskNameOf(known))" @click="emit('close')">
          {{ workOrTaskNameOf(known) }} {{ known.title }}
        </a>
        <span v-else-if="log.handle" class="mono">{{ log.handle }}</span>
        <span class="mono ink2">yarn {{ log.gate }}</span>
        <span :class="log.isRunning ? 'ink2' : 'c-err'">{{ log.isRunning ? 'running' : 'failed' }}</span>
      </template>
      <span class="grow"></span>
      <button class="btn gh" type="button" @click="emit('close')">
        Close <KeyCap scope="overlay" action="close" />
      </button>
    </div>
    <p v-for="line in runLines" :key="line" class="ink2 gatelog-note">{{ line }}</p>
    <p v-if="gateLogFailure" class="c-err gatelog-note" role="alert">{{ gateLogFailure }}</p>
    <p v-if="log && !log.isRunning" class="ink2 gatelog-note">No gate runs now. The log of the last failed run:</p>
    <p v-if="gateLog && !gateLog.isFound" class="ink2 gatelog-note">
      No gate runs now, and no log of a failed run is kept.
    </p>
    <pre v-else ref="shownText" class="mono gatelog-text" tabindex="0" aria-label="The gate log">{{
      gateLogText
    }}</pre>
  </ConsoleDialog>
</template>
