<script setup lang="ts">
import { RESTARTED_WORDS } from '../utils/answerWords'
import { age } from '../utils/ages'
import { clock } from '../utils/ages'
import { clockSeconds } from '../utils/ages'
import { computed } from 'vue'
import { lost } from '../stores/workData'
import { now } from '../stores/workData'
import { refusedCount } from '../stores/writeState'
import { sending } from '../stores/writeState'
import { site } from '../stores/workData'

const made = computed(() => {
  return site.value ? `made ${clockSeconds(site.value.madeAt)}` : ''
})

const lostWords = computed(() => {
  if (!lost.value) {
    return ''
  }
  if (lost.value.why === 'restarted') {
    return RESTARTED_WORDS
  }
  if (lost.value.why === 'said') {
    return lost.value.said
  }
  const ago = age(now.value, new Date(lost.value.at).toISOString())
  const stopped = `server stopped ${ago === 'now' ? 'just now' : `${ago} ago`}`
  return site.value
    ? `${stopped}, shown as of ${clock(site.value.madeAt)}, nothing can be sent`
    : `${stopped}, nothing is shown`
})

function reload(): void {
  window.location.reload()
}
</script>

<template>
  <div v-if="lost" class="sb off" role="status">
    <span class="row"><span class="dot"></span><b>Not live</b></span>
    <span>{{ lostWords }}</span>
    <span class="grow"></span>
    <button class="link" type="button" @click="reload">Reload</button>
  </div>
  <div v-else class="sb" role="status">
    <span v-if="sending" class="row"><span class="ring c-run"></span>Sending {{ sending.label }}</span>
    <span v-else-if="site" class="row"><span class="dot c-done"></span>Live</span>
    <span v-else class="row"><span class="ring c-idle"></span>Loading</span>
    <span>{{ sending ? 'the pane is locked: no double send' : made }}</span>
    <span v-if="refusedCount" class="row"
      ><span class="dot c-err"></span>{{ refusedCount }} write{{ refusedCount === 1 ? '' : 's' }} failed</span
    >
    <span class="grow"></span>
    <slot name="keys"></slot>
  </div>
</template>
