<script setup lang="ts">
import { RESTARTED_WORDS } from '../utils/refusals'
import { age } from '../utils/times'
import { clockTime } from '../utils/times'
import { clockTimeWithSeconds } from '../utils/times'
import { computed } from 'vue'
import { connectionLost } from '../stores/siteData'
import { now } from '../stores/siteData'
import { refusedCount } from '../stores/writeState'
import { writeUnderWay } from '../stores/writeState'
import { site } from '../stores/siteData'

const made = computed(() => {
  return site.value ? `made ${clockTimeWithSeconds(site.value.madeAt)}` : ''
})

const lostWords = computed(() => {
  if (!connectionLost.value) {
    return ''
  }
  if (connectionLost.value.why === 'restarted') {
    return RESTARTED_WORDS
  }
  if (connectionLost.value.why === 'said') {
    return connectionLost.value.said
  }
  const ago = age(now.value, new Date(connectionLost.value.at).toISOString())
  const stopped = `server stopped ${ago === 'now' ? 'just now' : `${ago} ago`}`
  return site.value
    ? `${stopped}, shown as of ${clockTime(site.value.madeAt)}, nothing can be sent`
    : `${stopped}, nothing is shown`
})

function reload(): void {
  window.location.reload()
}
</script>

<template>
  <div v-if="connectionLost" class="sb off" role="status">
    <span class="row"><span class="dot"></span><b>Not live</b></span>
    <span>{{ lostWords }}</span>
    <span class="grow"></span>
    <button class="link" type="button" @click="reload">Reload</button>
  </div>
  <div v-else class="sb" role="status">
    <span v-if="writeUnderWay" class="row"><span class="ring c-run"></span>Sending {{ writeUnderWay.label }}</span>
    <span v-else-if="site" class="row"><span class="dot c-done"></span>Live</span>
    <span v-else class="row"><span class="ring c-idle"></span>Loading</span>
    <span>{{ writeUnderWay ? 'the pane is locked: no double send' : made }}</span>
    <span v-if="refusedCount" class="row"
      ><span class="dot c-err"></span>{{ refusedCount }} write{{ refusedCount === 1 ? '' : 's' }} failed</span
    >
    <span class="grow"></span>
    <slot name="keys"></slot>
  </div>
</template>
