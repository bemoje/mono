<script setup lang="ts">
import FormFrame from './FormFrame.vue'
import type { RecordField } from '../utils/recordForm'
import { canSendRecord } from '../stores/recordState'
import { chooseKind } from '../stores/recordState'
import { closeRecordForm } from '../stores/recordState'
import { computed } from 'vue'
import { discardRecordForm } from '../stores/recordState'
import { recordFields } from '../stores/recordState'
import { recordFormName } from '../stores/recordState'
import { isRecordWriteUnderWay } from '../stores/recordState'
import { chosenKind } from '../stores/recordState'
import { recordKinds } from '../stores/recordState'
import { onMounted } from 'vue'
import { recordTarget } from '../stores/recordState'
import { recordRefusal } from '../stores/recordState'
import { refusals } from '../stores/writeState'
import { writeUnderWay } from '../stores/writeState'
import { startsFilled } from '../stores/recordState'
import { sendRecordForm } from '../stores/recordState'
import { fieldText } from '../stores/recordState'
import { typeInto } from '../stores/recordState'
import { useKeys } from '../composables/useKeys'
import { useTemplateRef } from 'vue'

/**
 * Recording an event, in the pane: a kind (`1` to `6`, while no field has the focus), the fields of that kind as
 * the site's data gives them, and Ctrl Enter, which alone sends. What is typed is a draft of this piece and kind;
 * a refusal keeps it all. The focus starts on the chosen kind, so the number keys work from the first press.
 */
const kindRow = useTemplateRef<HTMLElement>('kindRow')

const action = computed(() => {
  return `Record ${chosenKind.value?.title.toLowerCase() ?? 'event'}`
})

const isLocked = computed(() => {
  return Boolean(writeUnderWay.value)
})

function typed(field: RecordField, event: Event): void {
  typeInto(field, (event.target as HTMLInputElement | HTMLTextAreaElement).value)
}

useKeys('form', {
  pick: (chord) => {
    const chosen = recordKinds.value.find((one) => {
      return one.key === chord
    })
    if (!chosen || isLocked.value) {
      return false
    }
    chooseKind(chosen.type)
    return true
  },
})

onMounted(() => {
  kindRow.value?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus()
})
</script>

<template>
  <FormFrame
    title="Record"
    :note="recordTarget?.handle ? 'on' : 'on no piece'"
    :action="action"
    busy-word="Recording"
    :can-send="canSendRecord"
    :is-busy="isRecordWriteUnderWay"
    :refusal="recordRefusal"
    @send="sendRecordForm"
    @close="closeRecordForm"
    @dismiss="delete refusals[recordFormName]"
    @discard="discardRecordForm">
    <template v-if="recordTarget?.handle" #ref
      ><span class="ref">{{ recordTarget.label }}</span></template
    >
    <div ref="kindRow" class="kinds" role="tablist" aria-label="Kind">
      <button
        v-for="one in recordKinds"
        :key="one.type"
        :class="['chip', { on: chosenKind?.type === one.type }]"
        type="button"
        role="tab"
        :aria-selected="chosenKind?.type === one.type"
        :disabled="isLocked"
        @click="chooseKind(one.type)">
        <span class="kbd">{{ one.key }}</span> {{ one.title }}
      </button>
    </div>
    <template v-for="field in recordFields" :key="`${chosenKind?.type}/${field.name}`">
      <div v-if="field.values.length > 0" class="row choice">
        <span class="lab flat">{{ field.label }}</span>
        <button
          v-for="one in field.values"
          :key="one.value"
          :class="['chip', { on: fieldText(field) === one.value }]"
          type="button"
          :aria-pressed="fieldText(field) === one.value"
          :disabled="isLocked"
          @click="typeInto(field, one.value)">
          {{ one.words }}
        </button>
      </div>
      <label v-else class="col">
        <span class="lab">{{ field.label }}</span>
        <input
          v-if="field.valueType === 'number'"
          class="in"
          inputmode="numeric"
          autocomplete="off"
          :value="fieldText(field)"
          :readonly="isLocked"
          @input="typed(field, $event)" />
        <textarea
          v-else
          class="in ta"
          :rows="field.valueType === 'texts' || field.valueType === 'numbers' ? 6 : 3"
          :value="fieldText(field)"
          :readonly="isLocked"
          @input="typed(field, $event)"></textarea>
      </label>
    </template>
    <template #note>
      <template v-if="startsFilled">Starts from what is Up next</template>
    </template>
  </FormFrame>
</template>
