<script setup lang="ts">
import { countOf } from '../../../src/countOf'
import { clockTimeWithSeconds } from '../utils/times'
import { computed } from 'vue'
import { connectionLossWords } from '../utils/refusals'
import { connectionLost } from '../stores/siteData'
import { nowMs } from '../stores/siteData'
import { refusedCount } from '../stores/writeState'
import { writeUnderWay } from '../stores/writeState'
import { siteFacts } from '../stores/siteData'

const madeAtWords = computed(() => {
  return siteFacts.value ? `made ${clockTimeWithSeconds(siteFacts.value.madeAt)}` : ''
})

const lostWords = computed(() => {
  return connectionLossWords(connectionLost.value, siteFacts.value?.madeAt, nowMs.value)
})

function reloadPage(): void {
  window.location.reload()
}
</script>

<template>
  <div v-if="connectionLost" class="sb off" role="status">
    <span class="row"><span class="dot"></span><b>Not live</b></span>
    <span>{{ lostWords }}</span>
    <span class="grow"></span>
    <button class="link" type="button" @click="reloadPage">Reload</button>
  </div>
  <div v-else class="sb" role="status">
    <span v-if="writeUnderWay" class="row"><span class="ring c-run"></span>Sending {{ writeUnderWay.label }}</span>
    <span v-else-if="siteFacts" class="row"><span class="dot c-done"></span>Live</span>
    <span v-else class="row"><span class="ring c-idle"></span>Loading</span>
    <span>{{ writeUnderWay ? 'the pane is locked: no double send' : madeAtWords }}</span>
    <span v-if="refusedCount" class="row"
      ><span class="dot c-err"></span>{{ countOf(refusedCount, 'write') }} failed</span
    >
    <span class="grow"></span>
    <slot name="keys"></slot>
  </div>
</template>
