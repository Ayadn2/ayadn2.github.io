# Portfolio – Nivethan Ayadurai

Persönliche Portfolio-Seite, entstanden als Einzelarbeit im Modul **Web Engineering (BFH)**.

## Technologien
- HTML5 (semantische Struktur, Barrierefreiheit)
- CSS3 (Custom Properties, Flexbox, Grid, Media Queries, helles/dunkles Theme)
- JavaScript (ES6+, ES-Module, ohne Framework)
- D3.js 7 für das Sprachdiagramm
- GitHub REST API (Repositories, Sprachen)
- Formspree für den Versand des Kontaktformulars

## Struktur
```
index.html
datenschutz.html Datenschutzhinweis (eigene Seite)
css/style.css
js/main.js       Navigation, Theme, aktiver Menüpunkt
js/projects.js   Projekte über die GitHub-API, mit Caching
js/languages.js  Sprachdiagramm mit D3.js (ES-Modul)
js/contact.js    Kontaktformular: Validierung und Versand (ES-Modul)
img/             Profilfoto (WebP + JPG) und Favicon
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
- [x] Sprachdiagramm mit D3.js (Daten aller Repos kombiniert, gecacht)
- [x] Kontaktformular mit eigener Validierung und Versand über Formspree
- [x] Datenschutzhinweis als eigene Seite (Hosting, externe Dienste, localStorage, Kontaktformular)
