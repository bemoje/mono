<script setup lang="ts">
import FormFrame from './FormFrame.vue'
import { closeHoldForm } from '../stores/holdState'
import { computed } from 'vue'
import { dismissRefusal } from '../stores/writeState'
import { holdFormKey } from '../stores/holdState'
import { holdRefusalOf } from '../stores/holdState'
import type { holdTarget } from '../stores/holdState'
import { isAnyWriteUnderWay } from '../stores/writeState'
import { isWriteUnderWay } from '../stores/writeState'
import { onMounted } from 'vue'
import { sendHold } from '../stores/holdState'
import { useDraftText } from '../composables/useDraftText'
import { useTemplateRef } from 'vue'

// The hold is recorded as it is sent, so no sub agent starts on it from then
// on; Claude hears of it with the next chat message.
const props = defineProps<{ target: NonNullable<typeof holdTarget.value> }>()

const key = computed(() => {
  return holdFormKey('hold', props.target)
})
const until = useDraftText(key)
const untilField = useTemplateRef<HTMLInputElement>('untilField')

function discard(): void {
  until.value = ''
  closeHoldForm('hold', props.target)
}

onMounted(() => {
  untilField.value?.focus()
})
</script>

<template>
  <FormFrame
    title="Hold"
    :subtitle="target.title"
    :send-label="`Hold ${target.label}`"
    sending-label="Holding"
    :can-send="Boolean(until.trim())"
    :is-sending="isWriteUnderWay(key)"
    :refusal="holdRefusalOf('hold', target)"
    @send="sendHold(target, until)"
    @close="closeHoldForm('hold', target)"
    @dismiss="dismissRefusal(key)"
    @discard="discard">
    <label class="col">
      <span class="lab">Until: a date first (2026-12-19), or what it waits on</span>
      <input ref="untilField" v-model="until" class="in" autocomplete="off" :readonly="isAnyWriteUnderWay" />
    </label>
    <p class="meta">Nothing more is started on it until you start it. Claude tells you when the date has come.</p>
  </FormFrame>
</template>
