<script setup lang="ts">
import { age } from '../utils/ages'
import { clock } from '../utils/ages'
import { clockSeconds } from '../utils/ages'
import { computed } from 'vue'
import { lost } from '../stores/workData'
import { now } from '../stores/workData'
import { site } from '../stores/workData'

const made = computed(() => {
  return site.value ? `made ${clockSeconds(site.value.madeAt)}` : ''
})

const lostWords = computed(() => {
  if (!lost.value) {
    return ''
  }
  if (lost.value.why === 'restarted') {
    return 'the server was started again: reload this page to go on'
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
    <span v-if="site" class="row"><span class="dot c-done"></span>Live</span>
    <span v-else class="row"><span class="ring c-idle"></span>Loading</span>
    <span>{{ made }}</span>
    <span class="grow"></span>
    <slot name="keys"></slot>
  </div>
</template>
