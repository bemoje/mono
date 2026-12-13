<script setup lang="ts">
import FormFrame from './FormFrame.vue'
import type { RecordField } from '../utils/recordForm'
import { canSend } from '../stores/recordState'
import { chooseKind } from '../stores/recordState'
import { closeRecordForm } from '../stores/recordState'
import { computed } from 'vue'
import { discardRecordForm } from '../stores/recordState'
import { fields } from '../stores/recordState'
import { formName } from '../stores/recordState'
import { isBusy } from '../stores/recordState'
import { chosenKind } from '../stores/recordState'
import { kinds } from '../stores/recordState'
import { onMounted } from 'vue'
import { recordOn } from '../stores/recordState'
import { refusal } from '../stores/recordState'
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
    const chosen = kinds.value.find((one) => {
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
    :note="recordOn?.handle ? 'on' : 'on no piece'"
    :action="action"
    busy-word="Recording"
    :can-send="canSend"
    :is-busy="isBusy"
    :refusal="refusal"
    @send="sendRecordForm"
    @close="closeRecordForm"
    @dismiss="delete refusals[formName]"
    @discard="discardRecordForm">
    <template v-if="recordOn?.handle" #ref
      ><span class="ref">{{ recordOn.label }}</span></template
    >
    <div ref="kindRow" class="kinds" role="tablist" aria-label="Kind">
      <button
        v-for="one in kinds"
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
    <template v-for="field in fields" :key="`${chosenKind?.type}/${field.name}`">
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
          v-if="field.kind === 'number'"
          class="in"
          inputmode="numeric"
          autocomplete="off"
          :value="fieldText(field)"
          :readonly="isLocked"
          @input="typed(field, $event)" />
        <textarea
          v-else
          class="in ta"
          :rows="field.kind === 'texts' || field.kind === 'numbers' ? 6 : 3"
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
