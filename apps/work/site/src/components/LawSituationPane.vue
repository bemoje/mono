<script setup lang="ts">
import FormFrame from './FormFrame.vue'
import type { LawPaneForm } from '../stores/lawFormState'
import type { SituationFields } from '../utils/lawForm'
import { closeLawForm } from '../stores/lawFormState'
import { computed } from 'vue'
import { drafts } from '../stores/draftState'
import { focusList } from '../utils/focusList'
import { onMounted } from 'vue'
import { reactive } from 'vue'
import { parseSituationDraft } from '../utils/lawForm'
import { refusals } from '../stores/writeState'
import { sendLawWrite } from '../stores/lawFormState'
import { writeUnderWay } from '../stores/writeState'
import { newSituationBody } from '../utils/lawForm'
import { useTemplateRef } from 'vue'
import { watch } from 'vue'

/**
 * Describing a situation a law holds in: its name in capitals, what it covers, what can see the moment. A new one,
 * or one of the book said anew. Sent first when a law names one the book does not have; the law form is back after.
 */
const props = defineProps<{ form: Extract<LawPaneForm, { kind: 'situation' }> }>()

const startText = JSON.stringify(props.form.start)
const fields = reactive<SituationFields>(parseSituationDraft(drafts[props.form.key]) ?? JSON.parse(startText))
const field = useTemplateRef<HTMLInputElement>('field')

const refusal = computed(() => {
  return refusals[props.form.key]
})

const isLocked = computed(() => {
  return Boolean(writeUnderWay.value)
})

function discard(): void {
  delete drafts[props.form.key]
  delete refusals[props.form.key]
  closeLawForm()
  focusList()
}

function close(): void {
  closeLawForm()
  focusList()
}

async function submit(): Promise<void> {
  const name = fields.name.trim()
  const body = newSituationBody(fields)
  if (
    await sendLawWrite(
      { key: props.form.key, label: name, said: `${name} described.` },
      { path: '/api/laws/situation', body }
    )
  ) {
    closeLawForm()
    focusList()
  }
}

watch(
  fields,
  () => {
    const text = JSON.stringify(fields)
    if (text === startText) {
      delete drafts[props.form.key]
    } else {
      drafts[props.form.key] = text
    }
  },
  { deep: true }
)

onMounted(() => {
  field.value?.focus()
})
</script>

<template>
  <FormFrame
    title="Describe a situation"
    note="a new one, or one of the book said anew"
    action="Describe it"
    busy-word="Describing"
    :can-send="Boolean(fields.name.trim())"
    :is-busy="writeUnderWay?.name === form.key"
    :refusal="refusal"
    @send="submit"
    @close="close"
    @dismiss="delete refusals[form.key]"
    @discard="discard">
    <label class="col">
      <span class="lab">Its name, in capitals with underscores</span>
      <input
        ref="field"
        v-model="fields.name"
        class="in mono"
        placeholder="USING_A_LAW"
        autocomplete="off"
        spellcheck="false"
        :readonly="isLocked" />
    </label>
    <label class="col">
      <span class="lab">What it covers</span>
      <textarea v-model="fields.what" class="in ta" :readonly="isLocked"></textarea>
    </label>
    <label class="col">
      <span class="lab">What can see the moment: a hook, a command, or the reader</span>
      <input v-model="fields.seenBy" class="in" :readonly="isLocked" />
    </label>
  </FormFrame>
</template>
