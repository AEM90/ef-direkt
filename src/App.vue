<script setup>
import { onMounted } from 'vue'
import SiteHeader from './components/SiteHeader.vue'
import SiteFooter from './components/SiteFooter.vue'
import HeroSection from './components/HeroSection.vue'
import RequestForm from './components/RequestForm.vue'
import AboutSection from './components/AboutSection.vue'
import LegalPage from './components/LegalPage.vue'

const path = window.location.pathname.replace(/\/+$/, '') || '/'
const legal = {
  '/impressum': { title: 'Impressum', hint: 'Hier folgen die Pflichtangaben nach § 5 DDG (Name und Anschrift des Betreibers, Kontakt, ggf. Registereintrag, Umsatzsteuer-ID, Aufsichts- und Erlaubnisangaben).' },
  '/datenschutz': { title: 'Datenschutzerklärung', hint: 'Hier folgt die Datenschutzerklärung nach DSGVO (Verantwortlicher, Zwecke und Rechtsgrundlagen, Empfänger wie Hosting-Anbieter Vercel und E-Mail-Provider, Speicherdauer, Betroffenenrechte, WhatsApp-Hinweis).' },
  '/agb': { title: 'Allgemeine Geschäftsbedingungen', hint: 'Hier folgen die AGB des Betreibers.' },
}
const page = legal[path]
onMounted(() => {
  if (page) document.title = `${page.title} – Energie & Finanz Direkt`
})
</script>

<template>
  <a class="skip-link" href="#main">Zum Inhalt springen</a>
  <SiteHeader />
  <LegalPage v-if="page" v-bind="page" />
  <main v-else id="main">
    <HeroSection />
    <RequestForm />
    <AboutSection />
  </main>
  <SiteFooter />
</template>
