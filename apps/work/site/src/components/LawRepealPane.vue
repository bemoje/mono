<script setup lang="ts">
import FormFrame from './FormFrame.vue'
import type { LawPaneForm } from '../stores/lawFormState'
import type { SiteLaw } from '../../../src/server/siteFacts'
import { closeLawForm } from '../stores/lawFormState'
import { computed } from 'vue'
import { discardLawForm } from '../stores/lawFormState'
import { dismissRefusal } from '../stores/writeState'
import { isAnyWriteUnderWay } from '../stores/writeState'
import { isListFocused } from '../utils/focusList'
import { isWriteUnderWay } from '../stores/writeState'
import { onMounted } from 'vue'
import { refusals } from '../stores/writeState'
import { repealedLawBody } from '../utils/lawForm'
import { sendLawWrite } from '../stores/lawFormState'
import { closeFormAndShowLaw } from '../stores/lawFormState'
import { useDraftText } from '../composables/useDraftText'
import { useTemplateRef } from 'vue'

/**
 * Repealing a law, asking why: Shift R puts this in front and sends nothing. The law stays in the book as history,
 * so its number is never given to another. The reason is kept as a draft while it is typed.
 */
const props = defineProps<{ form: Extract<LawPaneForm, { kind: 'repeal' }> }>()

const whyField = useTemplateRef<HTMLTextAreaElement>('whyField')
const why = useDraftText(props.form.key, props.form.start)

const subtitle = computed(() => {
  const stays = 'it stays in the book, as history'
  return props.form.from ? `from ${props.form.from}, ${stays}` : stays
})

const refusal = computed(() => {
  return refusals[props.form.key]
})

async function sendRepeal(): Promise<void> {
  const { key, label, number } = props.form
  const body = repealedLawBody(number, why.value)
  if (await sendLawWrite({ key, label, said: `${label} repealed.` }, { path: '/api/laws/repeal', body })) {
    closeFormAndShowLaw(label, isRepealed)
  }
}

function isRepealed(law: SiteLaw): boolean {
  return Boolean(law.repealed)
}

/** A proposal's form, shown as the owner moves through the list, leaves the focus there. */
onMounted(() => {
  if (!props.form.from || !isListFocused()) {
    whyField.value?.focus()
  }
})
</script>

<template>
  <FormFrame
    :title="`Repeal ${form.label}?`"
    :subtitle="subtitle"
    :send-label="`Repeal ${form.label}`"
    sending-label="Repealing"
    :can-send="Boolean(why.trim())"
    :is-sending="isWriteUnderWay(form.key)"
    :refusal="refusal"
    @send="sendRepeal"
    @close="closeLawForm"
    @dismiss="dismissRefusal(form.key)"
    @discard="discardLawForm(form.key)">
    <label class="col">
      <span class="lab">Why it is repealed</span>
      <textarea ref="whyField" v-model="why" class="in ta" :readonly="isAnyWriteUnderWay"></textarea>
    </label>
  </FormFrame>
</template>
