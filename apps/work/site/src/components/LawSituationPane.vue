<script setup lang="ts">
import FormFrame from './FormFrame.vue'
import type { LawPaneForm } from '../stores/lawFormState'
import { closeLawForm } from '../stores/lawFormState'
import { computed } from 'vue'
import { discardLawForm } from '../stores/lawFormState'
import { dismissRefusal } from '../stores/writeState'
import { isAnyWriteUnderWay } from '../stores/writeState'
import { isWriteUnderWay } from '../stores/writeState'
import { onMounted } from 'vue'
import { parseSituationDraft } from '../utils/lawForm'
import { refusals } from '../stores/writeState'
import { sendLawWrite } from '../stores/lawFormState'
import { newSituationBody } from '../utils/lawForm'
import { useFieldsDraft } from '../composables/useFieldsDraft'
import { useTemplateRef } from 'vue'

/**
 * Describing a situation a law holds in: its name in capitals, what it covers, what can see the moment. A new one,
 * or one of the book said anew. Sent first when a law names one the book does not have; the law form is back after.
 */
const props = defineProps<{ form: Extract<LawPaneForm, { kind: 'situation' }> }>()

const fields = useFieldsDraft(props.form.key, props.form.start, parseSituationDraft)
const nameField = useTemplateRef<HTMLInputElement>('nameField')

const refusal = computed(() => {
  return refusals[props.form.key]
})

async function sendSituation(): Promise<void> {
  const name = fields.name.trim()
  const body = newSituationBody(fields)
  if (
    await sendLawWrite(
      { key: props.form.key, label: name, said: `${name} described.` },
      { path: '/api/laws/situation', body }
    )
  ) {
    closeLawForm()
  }
}

onMounted(() => {
  nameField.value?.focus()
})
</script>

<template>
  <FormFrame
    title="Describe a situation"
    subtitle="a new one, or one of the book said anew"
    send-label="Describe it"
    sending-label="Describing"
    :can-send="Boolean(fields.name.trim())"
    :is-sending="isWriteUnderWay(form.key)"
    :refusal="refusal"
    @send="sendSituation"
    @close="closeLawForm"
    @dismiss="dismissRefusal(form.key)"
    @discard="discardLawForm(form.key)">
    <label class="col">
      <span class="lab">Its name, in capitals with underscores</span>
      <input
        ref="nameField"
        v-model="fields.name"
        class="in mono"
        placeholder="USING_A_LAW"
        autocomplete="off"
        spellcheck="false"
        :readonly="isAnyWriteUnderWay" />
    </label>
    <label class="col">
      <span class="lab">What it covers</span>
      <textarea v-model="fields.what" class="in ta" :readonly="isAnyWriteUnderWay"></textarea>
    </label>
    <label class="col">
      <span class="lab">What can see the moment: a hook, a command, or the reader</span>
      <input v-model="fields.seenBy" class="in" :readonly="isAnyWriteUnderWay" />
    </label>
  </FormFrame>
</template>
