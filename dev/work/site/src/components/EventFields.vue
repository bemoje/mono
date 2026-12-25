<script setup lang="ts">
/** The fields of an event, each under its own name: a text as it is, a list in order. */
defineProps<{ fields: readonly { readonly name: string; readonly value: string | readonly string[] }[] }>()

/** A field's own name in words: `holdsUp` is "holds up". */
function wordsOf(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => {
    return ` ${letter.toLowerCase()}`
  })
}
</script>

<template>
  <div v-for="field in fields" :key="field.name" class="col field">
    <span class="lbl">{{ wordsOf(field.name) }}</span>
    <ol v-if="typeof field.value !== 'string'" class="list-values">
      <li v-for="(value, at) in field.value" :key="at" class="ink2 text">{{ value }}</li>
    </ol>
    <p v-else class="ink2 text">{{ field.value }}</p>
  </div>
</template>
