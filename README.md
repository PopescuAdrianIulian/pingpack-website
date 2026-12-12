# PingPack · site de prezentare

Landing page pentru PingPack, companionul de festival care merge fără internet: îți găsești gașca, trimiți SOS, iar organizatorul vede harta live a mulțimii (Nibiru 2026, Costinești).

Secțiuni: hero, video, macheta interactivă a aplicației iOS, dashboard-ul organizatorului (hartă cu simulare, analiză, agenți) rulând complet în browser, pitch deck și link spre cod.

## Pornire

```sh
npm i
npm run dev     # http://localhost:5190
npm run build   # build static în dist/
```

## Note

- Logica dashboard-ului (heatmap, simulare, agenți, analiză) e copiată în `src/vendor/` din `dashboard-nibiru`; datele sunt simulate, fără server AI.
- Macheta aplicației e în `public/app-mock/index.html`.
- Rapoartele PDF demo din `public/reports/` se regenerează cu `node scripts/make-reports.mjs` (are nevoie de Google Chrome).
