<script setup lang="ts">
import FormFrame from './FormFrame.vue'
import { closeHoldForm } from '../stores/holdState'
import { computed } from 'vue'
import { dismissRefusal } from '../stores/writeState'
import { holdFormKey } from '../stores/holdState'
import { holdRefusalOf } from '../stores/holdState'
import { isWriteUnderWay } from '../stores/writeState'
import { sendStart } from '../stores/holdState'
import type { startTarget } from '../stores/holdState'

const props = defineProps<{ target: NonNullable<typeof startTarget.value> }>()

const key = computed(() => {
  return holdFormKey('start', props.target)
})
</script>

<template>
  <FormFrame
    title="Start"
    :subtitle="target.title"
    :send-label="`Ask to start ${target.label}`"
    sending-label="Asking"
    :can-send="true"
    :is-sending="isWriteUnderWay(key)"
    :refusal="holdRefusalOf('start', target)"
    @send="sendStart(target)"
    @close="closeHoldForm('start', target)"
    @dismiss="dismissRefusal(key)"
    @discard="closeHoldForm('start', target)">
    <p class="ink2">
      The site starts no session: Claude hears of it with your next chat message, or when a session starts, and
      begins it then.
    </p>
  </FormFrame>
</template>
