<script setup>
import { computed } from 'vue'
const props = defineProps({
  id: { type: String, required: true },
  label: String,
  hint: String,
  error: String,
  optional: Boolean,
})
const describedby = computed(() => [props.hint && `${props.id}-hint`, props.error && `${props.id}-err`].filter(Boolean).join(' ') || undefined)
</script>

<template>
  <div class="field" :class="{ 'has-error': error }">
    <label :for="id">{{ label }}<span v-if="optional" class="opt"> (optional)</span></label>
    <p v-if="hint" :id="`${id}-hint`" class="hint">{{ hint }}</p>
    <slot :describedby="describedby" :invalid="!!error" />
    <p v-if="error" :id="`${id}-err`" class="err" role="alert">{{ error }}</p>
  </div>
</template>

<style>
.field { display: grid; gap: .4rem; align-content: start; }
.field > label { font-weight: 700; font-size: .975rem; color: var(--petrol-900); }
.field .opt { font-weight: 500; color: var(--ink-soft); }
.field .hint { font-size: .9rem; color: var(--ink-soft); line-height: 1.45; }
.field .err { color: var(--danger); font-size: .9rem; font-weight: 600; display: flex; gap: .4rem; }
.field .err::before { content: '!'; flex: none; width: 1.15rem; height: 1.15rem; border-radius: 50%; background: var(--danger); color: #fff; font-size: .75rem; display: grid; place-items: center; margin-top: .15rem; }
.input {
  width: 100%; min-height: 52px; padding: .75rem 1rem; font: inherit; color: var(--ink);
  background: #fff; border: 1.5px solid #b9b3a3; border-radius: 12px; transition: border-color .15s, box-shadow .15s;
}
textarea.input { min-height: 96px; resize: vertical; }
.input:hover { border-color: var(--petrol-700); }
.input:focus { outline: none; border-color: var(--petrol-700); box-shadow: 0 0 0 4px rgb(26 83 97 / .18); }
.input[aria-invalid='true'] { border-color: var(--danger); background: var(--danger-bg); }
.input-affix { position: relative; }
.input-affix .input { padding-right: 4.2rem; }
.input-affix span { position: absolute; right: 1rem; top: 50%; transform: translateY(-50%); color: var(--ink-soft); font-weight: 700; pointer-events: none; }
</style>
