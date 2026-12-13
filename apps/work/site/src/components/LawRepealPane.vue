<script setup lang="ts">
import FormFrame from './FormFrame.vue'
import type { LawPaneForm } from '../stores/lawFormState'
import { closeLawForm } from '../stores/lawFormState'
import { computed } from 'vue'
import { drafts } from '../stores/draftState'
import { focusList } from '../utils/focusList'
import { onMounted } from 'vue'
import { refusals } from '../stores/writeState'
import { repealedLawBody } from '../utils/lawForm'
import { sendLawWrite } from '../stores/lawFormState'
import { writeUnderWay } from '../stores/writeState'
import { closeFormAndShowLaw } from '../stores/lawFormState'
import { useTemplateRef } from 'vue'

/**
 * Repealing a law, asking why: Shift R puts this in front and sends nothing. The law stays in the book as history,
 * so its number is never given to another. The reason is kept as a draft while it is typed.
 */
const props = defineProps<{ form: Extract<LawPaneForm, { kind: 'repeal' }> }>()

const field = useTemplateRef<HTMLTextAreaElement>('field')

const label = computed(() => {
  return `LAW-${props.form.number}`
})

const why = computed({
  get: () => {
    return drafts[props.form.key] ?? props.form.start
  },
  set: (typed: string) => {
    if (typed === props.form.start) {
      delete drafts[props.form.key]
    } else {
      drafts[props.form.key] = typed
    }
  },
})

const refusal = computed(() => {
  return refusals[props.form.key]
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
  const body = repealedLawBody(props.form.number, why.value)
  if (
    await sendLawWrite(
      { key: props.form.key, label: label.value, said: `${label.value} repealed.` },
      { path: '/api/laws/repeal', body }
    )
  ) {
    closeFormAndShowLaw(label.value)
    focusList()
  }
}

onMounted(() => {
  field.value?.focus()
})
</script>

<template>
  <FormFrame
    :title="`Repeal ${label}?`"
    :note="form.from ? `from ${form.from}, it stays in the book, as history` : 'it stays in the book, as history'"
    :action="`Repeal ${label}`"
    busy-word="Repealing"
    :can-send="Boolean(why.trim())"
    :is-busy="writeUnderWay?.name === form.key"
    :refusal="refusal"
    @send="submit"
    @close="close"
    @dismiss="delete refusals[form.key]"
    @discard="discard">
    <label class="col">
      <span class="lab">Why it is repealed</span>
      <textarea ref="field" v-model="why" class="in ta" :readonly="Boolean(writeUnderWay)"></textarea>
    </label>
  </FormFrame>
</template>
