<script setup>
defineProps({ title: String, hint: String })
</script>

<template>
  <main id="main" class="legal">
    <div class="wrap">
      <a href="/" class="back">← Zur Startseite</a>
      <h1>{{ title }}</h1>
      <p class="draft">PLATZHALTER – dieser Text ist noch nicht rechtsverbindlich und muss vor dem Livegang vom Betreiber bzw. einer rechtlichen Beratung geliefert werden.</p>
      <p>{{ hint }}</p>
      <slot />
    </div>
  </main>
</template>

<style scoped>
.legal { padding: 3rem 0 6rem; min-height: 60vh; }
.wrap { max-width: 760px; display: grid; gap: 1.2rem; }
h1 { font-size: clamp(2rem, 4vw, 3rem); }
.back { font-weight: 600; }
.draft { background: #fff3d6; color: #5c3f08; padding: 1rem 1.2rem; border-radius: 12px; border-left: 4px solid var(--gold-strong); }
</style>
