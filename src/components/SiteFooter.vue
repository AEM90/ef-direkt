<template>
  <footer class="footer">
    <div class="wrap row">
      <div>
        <p class="name">Energie &amp; Finanz <span>Direkt</span></p>
        <p class="tag">Persönlich · Jährlich · Optimiert</p>
        <!-- PLATZHALTER: Firmenanschrift, Telefon, E-Mail -->
        <p class="addr">[PLATZHALTER: Anschrift, Telefon, E-Mail]</p>
      </div>
      <nav aria-label="Rechtliches">
        <a href="/impressum">Impressum</a>
        <a href="/datenschutz">Datenschutz</a>
        <a href="/agb">AGB</a>
      </nav>
    </div>
    <div class="wrap copy">© {{ new Date().getFullYear() }} Energie &amp; Finanz Direkt</div>
  </footer>
</template>

<style scoped>
.footer { background: var(--petrol-950); color: #b9ced2; padding: 3rem 0 1.5rem; }
.row { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2rem; }
.name { font-family: var(--font-display); font-size: 1.5rem; color: #fff; font-weight: 600; }
.name span { color: var(--gold); }
.tag { letter-spacing: .14em; text-transform: uppercase; font-size: .78rem; margin-top: .25rem; }
.addr { margin-top: 1rem; font-size: .95rem; }
nav { display: flex; gap: 1.5rem; flex-wrap: wrap; align-items: start; }
nav a { color: #fff; text-underline-offset: 4px; }
nav a:hover { color: var(--gold); }
.copy { margin-top: 2.5rem; padding-top: 1.25rem; border-top: 1px solid rgb(255 255 255 / .12); font-size: .85rem; }
</style>
