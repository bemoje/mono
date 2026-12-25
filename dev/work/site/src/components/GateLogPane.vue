<script setup lang="ts">
import ConsoleDialog from './ConsoleDialog.vue'
import KeyCap from './KeyCap.vue'
import { ago } from '../utils/times'
import { answeredAt } from '../stores/gateLogState'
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

/**
 * The newest gate log (`g g`), in the console's dialog: the heading says who wrote it and its state, the text
 * grows as the gate writes and follows its end unless the reader scrolled up. The server is asked only while this is
 * mounted.
 */
const emit = defineEmits<{ close: [] }>()

const NEAR_END_PX = 24
const shownText = useTemplateRef<HTMLElement>('shownText')
let stop: (() => void) | undefined

const log = computed(() => {
  return gateLog.value?.isFound ? gateLog.value : undefined
})

/** The work or task that runs it when the site knows it; a closed one older than this week is named by its handle only. */
const known = computed(() => {
  const handle = log.value?.handle
  return siteFacts.value ? workOrTaskOfHandle(siteFacts.value, handle) : undefined
})

/** What runs now, or what failed last: also a gate whose log is not under .work/, so not the log shown. */
const runLines = computed(() => {
  return siteFacts.value ? gateLines(siteFacts.value.gates, nowMs.value, log.value?.modifiedAt) : []
})

/** The state of the log shown, not of the gates. */
const state = computed(() => {
  if (!log.value) {
    return ''
  }
  return log.value.isPassed
    ? 'this log: passed'
    : `this log: last written ${ago(answeredAt.value, new Date(log.value.modifiedAt).toISOString())}`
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
        <span v-else class="mono">{{ log.handle ?? log.path }}</span>
        <span class="mono ink2">{{ log.role }}</span>
        <span :class="log.isPassed ? 'c-done' : 'ink2'">{{ state }}</span>
      </template>
      <span class="grow"></span>
      <button class="btn gh" type="button" @click="emit('close')">
        Close <KeyCap scope="overlay" action="close" />
      </button>
    </div>
    <p v-for="line in runLines" :key="line" class="ink2 gatelog-note">{{ line }}</p>
    <p v-if="gateLogFailure" class="c-err gatelog-note" role="alert">{{ gateLogFailure }}</p>
    <p v-if="gateLog && !gateLog.isFound" class="ink2 gatelog-note">No gate log under .work/ yet.</p>
    <pre v-else ref="shownText" class="mono gatelog-text" tabindex="0" aria-label="The gate log">{{
      gateLogText
    }}</pre>
  </ConsoleDialog>
</template>
