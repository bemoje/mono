<script setup lang="ts">
import FormFrame from './FormFrame.vue'
import type { RecordField } from '../utils/recordForm'
import { canSendRecord } from '../stores/recordState'
import { chooseKind } from '../stores/recordState'
import { closeRecordForm } from '../stores/recordState'
import { computed } from 'vue'
import { discardRecordForm } from '../stores/recordState'
import { recordFields } from '../stores/recordState'
import { dismissRecordRefusal } from '../stores/recordState'
import { isRecordWriteUnderWay } from '../stores/recordState'
import { chosenKind } from '../stores/recordState'
import { recordKinds } from '../stores/recordState'
import { onMounted } from 'vue'
import { nextTick } from 'vue'
import { recordTarget } from '../stores/recordState'
import { recordRefusal } from '../stores/recordState'
import { isAnyWriteUnderWay } from '../stores/writeState'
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

const ROWS_OF_A_LIST = 6
const ROWS_OF_A_TEXT = 3

const sendLabel = computed(() => {
  return `Record ${chosenKind.value?.title.toLowerCase() ?? 'event'}`
})

/** A field of several values, one a line, is taller than one of a text. */
function rowsOfField(field: RecordField): number {
  return field.valueType === 'texts' || field.valueType === 'numbers' ? ROWS_OF_A_LIST : ROWS_OF_A_TEXT
}

function typeFromInput(field: RecordField, event: Event): void {
  // The cast holds because the listener is the field's own: an input or a textarea
  typeInto(field, (event.target as HTMLInputElement | HTMLTextAreaElement).value)
}

useKeys('form', {
  pick: (chord) => {
    const chosen = recordKinds.value.find((one) => {
      return one.key === chord
    })
    if (!chosen || isAnyWriteUnderWay.value) {
      return false
    }
    chooseKind(chosen.type)
    if (kindRow.value?.contains(document.activeElement)) {
      void nextTick(focusChosenKind)
    }
    return true
  },
})

/** The chosen kind holds the focus of the kinds' row, so its ring and its colour mark one kind. */
function focusChosenKind(): void {
  kindRow.value?.querySelector<HTMLElement>('[aria-selected="true"]')?.focus()
}

onMounted(focusChosenKind)
</script>

<template>
  <FormFrame
    title="Record"
    :subtitle="recordTarget?.handle ? 'on' : 'on no piece'"
    :send-label="sendLabel"
    sending-label="Recording"
    :can-send="canSendRecord"
    :is-sending="isRecordWriteUnderWay"
    :refusal="recordRefusal"
    @send="sendRecordForm"
    @close="closeRecordForm"
    @dismiss="dismissRecordRefusal"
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
        :disabled="isAnyWriteUnderWay"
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
          :disabled="isAnyWriteUnderWay"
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
          :readonly="isAnyWriteUnderWay"
          @input="typeFromInput(field, $event)" />
        <textarea
          v-else
          class="in ta"
          :rows="rowsOfField(field)"
          :value="fieldText(field)"
          :readonly="isAnyWriteUnderWay"
          @input="typeFromInput(field, $event)"></textarea>
      </label>
    </template>
    <template #note>
      <template v-if="startsFilled">Starts from what is Up next</template>
    </template>
  </FormFrame>
</template>
