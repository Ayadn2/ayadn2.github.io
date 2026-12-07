/**
 * Portfolio – projects.js
 * Projekte live über die GitHub-API laden, im Browser zwischenspeichern
 * (Caching) und als Karten anzeigen.
 *
 * Ablauf:
 *   1. Im Cache (localStorage) nachsehen
 *      - Daten jünger als 1 Stunde: direkt anzeigen, keine Anfrage an GitHub
 *   2. Sonst Repositories per fetch() von der GitHub-REST-API holen
 *      und im Cache speichern
 *   3. Daten aufbereiten und für jedes Repo eine Karte ins DOM einfügen
 *   4. Fehler: veraltete Cache-Daten anzeigen, falls vorhanden,
 *      sonst Meldung mit "Erneut versuchen"
 */

const GITHUB_USER = 'Ayadn2';
const API_URL = `https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&per_page=100`;

const CACHE_KEY = 'portfolio:github-repos';
const CACHE_TTL = 60 * 60 * 1000; // 1 Stunde in Millisekunden

document.addEventListener('DOMContentLoaded', () => {
  const list = document.getElementById('project-list');
  const status = document.getElementById('project-status');
  if (list) loadProjects(list, status);
});

/* ---------- Daten laden (mit Cache) ---------- */
async function loadProjects(list, status) {
  const cached = readCache();

  // 1. Frische Daten im Cache: sofort anzeigen, GitHub wird nicht gefragt
  if (cached && Date.now() - cached.savedAt < CACHE_TTL) {
    renderProjects(list, cached.projects);
    showStatus(status, cached.savedAt, 'zwischengespeichert');
    return;
  }

  // 2. Kein oder veralteter Cache: neu von GitHub laden
  showLoading(list);

  try {
    const response = await fetch(API_URL, {
      headers: { Accept: 'application/vnd.github+json' },
    });

    // fetch() wirft bei 404/403 keinen Fehler – darum selbst prüfen
    if (!response.ok) {
      throw new Error(`GitHub-API antwortet mit Status ${response.status}`);
    }

    const projects = prepareRepos(await response.json());
    const savedAt = writeCache(projects);

    renderProjects(list, projects);
    showStatus(status, savedAt, 'live von GitHub');
  } catch (error) {
    console.error('Projekte konnten nicht geladen werden:', error);

    // 3. Fallback: lieber alte Daten zeigen als gar nichts
    if (cached) {
      renderProjects(list, cached.projects);
      showStatus(status, cached.savedAt, 'GitHub nicht erreichbar, gespeicherter Stand');
    } else {
      showError(list, status);
    }
  }
}

/* ---------- Cache (localStorage) ---------- */
function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;

    const cached = JSON.parse(raw);
    if (!Array.isArray(cached.projects) || typeof cached.savedAt !== 'number') return null;
    return cached;
  } catch (error) {
    // localStorage gesperrt (z. B. privater Modus) oder Daten beschädigt
    return null;
  }
}

function writeCache(projects) {
  const savedAt = Date.now();
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt, projects }));
  } catch (error) {
    // Speichern nicht möglich: Seite funktioniert trotzdem, nur ohne Cache
  }
  return savedAt;
}

/* ---------- Daten aufbereiten ---------- */
// Nur die Felder behalten, die wirklich angezeigt werden (kleiner Cache)
function prepareRepos(repos) {
  return repos
    .filter((repo) => !repo.fork && !repo.archived)
    .map((repo) => ({
      name: repo.name,
      description: repo.description || 'Keine Beschreibung vorhanden.',
      language: repo.language,
      stars: repo.stargazers_count,
      updated: repo.pushed_at, // ISO-Text, lässt sich als JSON speichern
      url: repo.html_url,
      homepage: repo.homepage,
    }))
    .sort((a, b) => new Date(b.updated) - new Date(a.updated));
}

/* ---------- Darstellung ---------- */
function renderProjects(list, projects) {
  list.replaceChildren(); // alten Inhalt (Ladezustand) entfernen
  list.setAttribute('aria-busy', 'false');

  if (projects.length === 0) {
    list.append(createMessage('Noch keine öffentlichen Projekte vorhanden.'));
    return;
  }

  projects.forEach((project) => list.append(createProjectCard(project)));
}

function createProjectCard(project) {
  const card = createElement('article', 'card project');

  const title = createElement('h3', 'card__title', formatName(project.name));
  const description = createElement('p', '', project.description);

  const meta = createElement('ul', 'tags');
  if (project.language) meta.append(createElement('li', 'tag', project.language));
  meta.append(createElement('li', 'tag tag--muted', `Aktualisiert ${formatDate(project.updated)}`));
  if (project.stars > 0) meta.append(createElement('li', 'tag tag--muted', `★ ${project.stars}`));

  const links = createElement('div', 'project__links');
  links.append(createLink(project.url, 'Code ansehen'));
  if (project.homepage) links.append(createLink(project.homepage, 'Live-Seite'));

  card.append(title, description, meta, links);
  return card;
}

// Kleine Info unter den Karten, woher die Daten stammen
function showStatus(status, savedAt, source) {
  if (!status) return;
  status.textContent = `Stand: ${formatRelative(savedAt)} · ${source}`;
}

function showLoading(list) {
  list.setAttribute('aria-busy', 'true');
  list.replaceChildren();
  // Drei Platzhalter-Karten ("Skeleton") während des Ladens
  for (let i = 0; i < 3; i++) {
    list.append(createElement('div', 'card project project--skeleton'));
  }
}

function showError(list, status) {
  list.setAttribute('aria-busy', 'false');
  list.replaceChildren();
  if (status) status.textContent = '';

  const message = createMessage('Die Projekte konnten gerade nicht von GitHub geladen werden.');
  const retry = createElement('button', 'btn btn--ghost', 'Erneut versuchen');
  retry.type = 'button';
  retry.addEventListener('click', () => loadProjects(list, status));
  message.append(retry);

  list.append(message);
}

/* ---------- Hilfsfunktionen ---------- */

// Elemente mit textContent erzeugen: sicher, weil Text nie als HTML interpretiert wird
function createElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function createLink(href, text) {
  const link = createElement('a', 'project__link', text);
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener';
  return link;
}

function createMessage(text) {
  const box = createElement('div', 'card project project--placeholder');
  box.append(createElement('p', '', text));
  return box;
}

// "mein-cooles_projekt" -> "Mein cooles projekt", "*.github.io" -> "Portfolio-Webseite"
function formatName(name) {
  if (name.toLowerCase().endsWith('.github.io')) return 'Portfolio-Webseite';
  const text = name.replace(/[-_]/g, ' ');
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const dateFormatter = new Intl.DateTimeFormat('de-CH', { month: 'short', year: 'numeric' });
const relativeFormatter = new Intl.RelativeTimeFormat('de', { numeric: 'auto' });

function formatDate(isoText) {
  return dateFormatter.format(new Date(isoText));
}

// z. B. "vor 5 Minuten", "jetzt"
function formatRelative(timestamp) {
  const minutes = Math.round((timestamp - Date.now()) / 60000);
  if (Math.abs(minutes) < 60) return relativeFormatter.format(minutes, 'minute');
  return relativeFormatter.format(Math.round(minutes / 60), 'hour');
}
