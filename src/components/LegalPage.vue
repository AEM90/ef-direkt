<script setup>
import { SHOW_DRAFT_BANNER } from '../content/legal/index.js'
defineProps({ title: String, html: String })
</script>

<template>
  <main id="main" class="legal">
    <div class="wrap">
      <a href="/" class="back">← Zur Startseite</a>
      <h1>{{ title }}</h1>
      <p v-if="SHOW_DRAFT_BANNER" class="draft">
        ENTWURF – nicht rechtsverbindlich. Dieser Text ist eine Arbeitsgrundlage und muss vor der Veröffentlichung vom Betreiber und einer Rechtsberatung geprüft werden.
        Gelb markierte Stellen sind noch offen.
      </p>
      <!-- Inhalt stammt aus den eigenen Dateien in src/content/legal (vertrauenswürdig, kein Nutzerinhalt) -->
      <div class="prose" v-html="html" />
    </div>
  </main>
</template>

<style scoped>
.legal { padding: 3rem 0 6rem; min-height: 60vh; }
.wrap { max-width: 760px; display: grid; gap: 1.2rem; }
h1 { font-size: clamp(2rem, 4vw, 3rem); }
.back { font-weight: 600; }
.draft { background: #fff3d6; color: #5c3f08; padding: 1rem 1.2rem; border-radius: 12px; border-left: 4px solid var(--gold-strong); font-size: .95rem; }
.prose :deep(h2) { font-size: 1.35rem; margin: 2rem 0 .6rem; }
.prose :deep(p), .prose :deep(ul) { margin: 0 0 .9rem; }
.prose :deep(ul) { padding-left: 1.3rem; }
.prose :deep(li) { margin-bottom: .3rem; }
.prose :deep(.meta) { color: var(--ink-soft); font-size: .9rem; }
.prose :deep(.ph) { background: #fff3b0; padding: 0 .25em; border-radius: 4px; }
</style>
