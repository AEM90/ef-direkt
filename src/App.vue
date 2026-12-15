<script setup>
import { onMounted } from 'vue'
import SiteHeader from './components/SiteHeader.vue'
import SiteFooter from './components/SiteFooter.vue'
import HeroSection from './components/HeroSection.vue'
import TransparencySection from './components/TransparencySection.vue'
import RequestForm from './components/RequestForm.vue'
import AboutSection from './components/AboutSection.vue'
import LegalPage from './components/LegalPage.vue'
import RevocationPage from './components/RevocationPage.vue'
import { legalPages } from './content/legal/index.js'

const path = window.location.pathname.replace(/\/+$/, '') || '/'
const page = legalPages[path]
const isRevocation = path === '/widerruf'
onMounted(() => {
  if (page) document.title = `${page.title} – Energie & Finanz Direkt`
})
</script>

<template>
  <a class="skip-link" href="#main">Zum Inhalt springen</a>
  <SiteHeader />
  <LegalPage v-if="page" :title="page.title" :html="page.html" />
  <RevocationPage v-else-if="isRevocation" />
  <main v-else id="main">
    <HeroSection />
    <TransparencySection />
    <RequestForm />
    <AboutSection />
  </main>
  <SiteFooter />
</template>
