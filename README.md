# Portfolio – Nivethan Ayadurai

Persönliche Portfolio-Seite, entstanden als Einzelarbeit im Modul **Web Engineering (BFH)**.

## Technologien
- HTML5 (semantische Struktur, Barrierefreiheit)
- CSS3 (Custom Properties, Flexbox, Grid, Media Queries, helles/dunkles Theme)
- JavaScript (ES6+, ohne Framework)

## Struktur
```
index.html
css/style.css
js/main.js       Navigation, Theme, aktiver Menüpunkt
js/projects.js   Projekte über die GitHub-API, mit Caching
img/             Profilfoto (WebP + JPG)
```

## Lokal starten
Mit der Live-Server-Erweiterung in VS Code oder im Terminal:
```
npx serve
```

## Roadmap
- [x] Grundgerüst, responsive Navigation, Theme-Toggle
- [x] Persönliche Inhalte und Werdegang als Zeitleiste
- [x] Projekte dynamisch über die GitHub-API laden
- [x] Caching der GitHub-Daten (localStorage, 1 Stunde, Fallback bei Fehlern)
- [x] Profilfoto, grünes Farbschema, Logo
- [ ] Diagramm (Chart.js/D3.js)
- [ ] Kontaktformular mit Validierung
