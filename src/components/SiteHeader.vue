<script setup>
import mark from '../assets/logo-mark.webp'
</script>

<template>
  <header class="site-header">
    <div class="wrap bar">
      <a href="/" class="brand" aria-label="Energie &amp; Finanz Direkt – Startseite">
        <img :src="mark" width="238" height="220" alt="" />
        <span class="wm"><span class="t">Energie <b>&amp;</b> Finanz</span><span class="d">DIREKT</span></span>
      </a>
      <nav aria-label="Hauptnavigation">
        <a href="/#ablauf" class="nl">So läuft es ab</a>
        <a href="/#ueber-uns" class="nl">Über uns</a>
        <a href="/#anfrage" class="btn btn-dark cta">Anfrage starten</a>
      </nav>
    </div>
  </header>
</template>

<style scoped>
.site-header { position: sticky; top: 0; z-index: 50; background: #fff; border-bottom: 1px solid var(--line); }
.bar { display: flex; align-items: center; justify-content: space-between; gap: 1rem; height: 76px; }
.brand { display: flex; align-items: center; gap: .75rem; text-decoration: none; }
.brand img { height: 48px; width: auto; }
.wm { display: grid; line-height: 1; }
.t { font: 800 1.3rem/1.1 var(--font-body); color: var(--petrol-800); letter-spacing: -.02em; }
.t b { color: var(--gold-strong); }
.d { font: 700 .72rem/1 var(--font-body); letter-spacing: .5em; color: var(--gold-strong); margin-top: .3rem; }
nav { display: flex; align-items: center; gap: 1.75rem; }
.nl { color: var(--petrol-900); text-decoration: none; font-weight: 600; font-size: .98rem; }
.nl:hover { text-decoration: underline; text-decoration-color: var(--gold-strong); text-decoration-thickness: 2px; }
.cta { min-height: 44px; padding: .6rem 1.2rem; font-size: .95rem; color: #fff; }
@media (max-width: 720px) { .nl { display: none; } .brand img { height: 42px; } .t { font-size: 1.1rem; } .bar { height: 68px; } }
</style>
