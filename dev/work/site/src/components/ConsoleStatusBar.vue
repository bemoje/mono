<script setup lang="ts">
import { countOf } from '../../../src/countOf'
import { timeText } from '../utils/times'
import { computed } from 'vue'
import { connectionLossWords } from '../utils/refusals'
import { connectionLost } from '../stores/shellData'
import { declinedWords } from '../stores/declinedState'
import { nowMs } from '../stores/shellData'
import { refusedCount } from '../stores/writeState'
import { writeUnderWay } from '../stores/writeState'
import { shell } from '../stores/shellData'
import { shownMadeAt } from '../stores/shownData'

const madeAtWords = computed(() => {
  return shownMadeAt.value ? `made ${timeText(nowMs.value, shownMadeAt.value)}` : ''
})

const lostWords = computed(() => {
  return connectionLossWords(connectionLost.value, shownMadeAt.value, nowMs.value)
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
    <span v-else-if="shell" class="row"><span class="dot c-done"></span>Live</span>
    <span v-else class="row"><span class="ring c-idle"></span>Loading</span>
    <span>{{ writeUnderWay ? 'the forms are locked: no double send' : madeAtWords }}</span>
    <span v-if="refusedCount" class="row"
      ><span class="dot c-err"></span>{{ countOf(refusedCount, 'write') }} failed</span
    >
    <span v-if="declinedWords" class="c-err declined">{{ declinedWords }}</span>
    <span class="grow"></span>
    <slot name="keys"></slot>
  </div>
</template>
