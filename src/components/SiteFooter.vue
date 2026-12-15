<script setup>
import { computed } from 'vue'
import { company } from '../content/company.js'
import { partnerRevocationUrl } from '../content/links.js'

const isPlaceholder = (v) => String(v).startsWith('[')
const telHref = computed(() => {
  if (isPlaceholder(company.telefon)) return null
  const digits = company.telefon.replace(/[^\d+]/g, '')
  return 'tel:' + (digits.startsWith('0') ? '+49' + digits.slice(1) : digits)
})
</script>

<template>
  <footer class="footer">
    <div class="wrap row">
      <div class="brand">
        <p class="name">Energie &amp; Finanz <span>Direkt</span></p>
        <p class="tag">Persönlich · Jährlich · Optimiert</p>
        <p class="what">Vermittlung von Strom- und Gaslieferverträgen. Für Sie kostenlos – der Liefervertrag entsteht direkt mit dem Energieversorger.</p>
      </div>

      <div class="col">
        <h2>Kontakt</h2>
        <address>
          {{ company.firma }} – Inh. {{ company.inhaber }}<br />
          {{ company.strasse }}<br />
          {{ company.plz }} {{ company.ort }}
        </address>
        <p class="lines">
          <template v-if="telHref"><a :href="telHref">{{ company.telefon }}</a><br /></template>
          <a v-if="!isPlaceholder(company.email)" :href="'mailto:' + company.email">{{ company.email }}</a><span v-else>{{ company.email }}</span>
        </p>
      </div>

      <nav class="col" aria-label="Seitennavigation">
        <h2>Auf dieser Seite</h2>
        <a href="/#ablauf">So läuft es ab</a>
        <a href="/#transparenz">Was wir tun</a>
        <a href="/#anfrage">Anfrage stellen</a>
        <a href="/#ueber-uns">Über uns</a>
      </nav>

      <nav class="col" aria-label="Rechtliches">
        <h2>Rechtliches</h2>
        <a href="/impressum">Impressum</a>
        <a href="/datenschutz">Datenschutz</a>
        <a href="/agb">AGB</a>
      </nav>

      <div class="col revoke">
        <h2>Widerruf</h2>
        <a href="/widerruf" class="rbtn">
          <strong>Vertrag widerrufen</strong>
          <span>Persönliche Anfrage &amp; Beratung</span>
        </a>
        <a :href="partnerRevocationUrl" target="_blank" rel="noopener" class="rbtn">
          <strong>Vertrag widerrufen <span aria-hidden="true">↗</span></strong>
          <span>Online selbst berechnet</span>
        </a>
      </div>
    </div>
    <div class="wrap copy">© {{ new Date().getFullYear() }} {{ company.firma }} – Inh. {{ company.inhaber }}</div>
  </footer>
</template>

<style scoped>
.footer { background: var(--petrol-950); color: #b9ced2; padding: 3rem 0 1.5rem; }
.row { display: grid; gap: 2.25rem 2rem; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); }
@media (min-width: 1000px) { .row { grid-template-columns: 1.5fr 1.15fr 1fr .8fr 1.25fr; } }
.name { font-family: var(--font-display); font-size: 1.5rem; color: #fff; font-weight: 600; }
.name span { color: var(--gold); }
.tag { letter-spacing: .14em; text-transform: uppercase; font-size: .78rem; margin-top: .25rem; }
.what { margin-top: 1rem; font-size: .95rem; max-width: 26rem; }
.col { display: grid; gap: .45rem; align-content: start; font-size: .95rem; }
.col h2 { font: 700 .8rem/1.2 var(--font-body); letter-spacing: .14em; text-transform: uppercase; color: var(--gold); margin-bottom: .35rem; }
address { font-style: normal; }
.lines { margin-top: .5rem; }
.footer a { color: #fff; text-underline-offset: 4px; }
.footer a:hover { color: var(--gold); }
.rbtn { display: grid; gap: .1rem; padding: .65rem .9rem; border: 1.5px solid var(--gold); border-radius: 12px; text-decoration: none; transition: background .15s; }
.footer .rbtn:hover { background: rgb(224 173 79 / .14); color: #fff; }
.rbtn strong { color: var(--gold); font-size: .98rem; }
.rbtn span { font-size: .82rem; color: #b9ced2; }
.revoke { gap: .6rem; }
.copy { margin-top: 2.5rem; padding-top: 1.25rem; border-top: 1px solid rgb(255 255 255 / .12); font-size: .85rem; }
</style>
