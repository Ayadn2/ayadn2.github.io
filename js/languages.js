/**
 * Portfolio – languages.js (ES-Modul)
 * Ringdiagramm der Programmiersprachen aus allen öffentlichen GitHub-Repos,
 * gezeichnet mit D3.js.
 *
 * Ablauf:
 *   1. Cache prüfen (localStorage, 1 Stunde gültig)
 *   2. Sonst: Repo-Liste laden, dann für JEDES Repo die Sprachen laden
 *      (parallel mit Promise.all) und die Bytes pro Sprache zusammenzählen
 *   3. Prozente berechnen, kleine Anteile zu "Andere" zusammenfassen
 *   4. Mit D3 ein Ringdiagramm (Donut) und eine Legende zeichnen
 *
 * Als Modul (type="module") hat die Datei ihren eigenen Gültigkeitsbereich:
 * Namen wie CACHE_KEY kollidieren nicht mit projects.js.
 */

const GITHUB_USER = 'Ayadn2';
const API_BASE = 'https://api.github.com';
const CACHE_KEY = 'portfolio:github-languages';
const CACHE_TTL = 60 * 60 * 1000; // 1 Stunde
const MAX_SLICES = 5; // höchstens 5 Sprachen einzeln, der Rest wird "Andere"

const chart = document.getElementById('language-chart-svg');
const legend = document.getElementById('language-legend');

if (chart && legend) init();

async function init() {
  // D3 wird von einem CDN geladen. Fehlt es, Seite trotzdem nicht kaputt machen.
  if (typeof window.d3 === 'undefined') {
    showMessage('Das Diagramm konnte nicht geladen werden.');
    return;
  }

  try {
    const data = await loadLanguages();
    if (data.slices.length === 0) {
      showMessage('Noch keine Sprachdaten vorhanden.');
      return;
    }
    drawDonut(data);
  } catch (error) {
    console.error('Sprachdaten konnten nicht geladen werden:', error);
    showMessage('Die Sprachdaten konnten gerade nicht von GitHub geladen werden.');
  }
}

/* ---------- Daten laden und kombinieren ---------- */
async function loadLanguages() {
  const cached = readCache();
  if (cached && Date.now() - cached.savedAt < CACHE_TTL) return cached.data;

  try {
    const repos = await fetchJson(`${API_BASE}/users/${GITHUB_USER}/repos?per_page=100`);
    const ownRepos = repos.filter((repo) => !repo.fork && !repo.archived);

    // Eine Anfrage pro Repo, alle gleichzeitig
    const languagesPerRepo = await Promise.all(
      ownRepos.map((repo) => fetchJson(repo.languages_url))
    );

    const data = summarize(languagesPerRepo);
    writeCache(data);
    return data;
  } catch (error) {
    if (cached) return cached.data; // lieber alte Daten als gar keine
    throw error;
  }
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
  if (!response.ok) throw new Error(`GitHub-API antwortet mit Status ${response.status}`);
  return response.json();
}

// [{HTML: 1200, CSS: 800}, {JavaScript: 500, CSS: 100}]
//   -> { count: 3, slices: [{name: 'HTML', bytes: 1200, percent: 46.2}, ...] }
function summarize(languagesPerRepo) {
  const totals = {};
  languagesPerRepo.forEach((languages) => {
    Object.entries(languages).forEach(([name, bytes]) => {
      totals[name] = (totals[name] || 0) + bytes;
    });
  });

  const sum = Object.values(totals).reduce((a, b) => a + b, 0);
  if (sum === 0) return { count: 0, slices: [] };

  const sorted = Object.entries(totals)
    .map(([name, bytes]) => ({ name, bytes }))
    .sort((a, b) => b.bytes - a.bytes);

  const main = sorted.slice(0, MAX_SLICES);
  const rest = sorted.slice(MAX_SLICES).reduce((a, lang) => a + lang.bytes, 0);
  if (rest > 0) main.push({ name: 'Andere', bytes: rest });

  return {
    count: sorted.length, // Anzahl aller Sprachen (inkl. derer in "Andere")
    slices: main.map((lang) => ({ ...lang, percent: (lang.bytes / sum) * 100 })),
  };
}

/* ---------- Cache ---------- */
function readCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY));
    return cached && cached.data && Array.isArray(cached.data.slices) ? cached : null;
  } catch (error) {
    return null;
  }
}

function writeCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), data }));
  } catch (error) {
    /* ohne Cache weiterarbeiten */
  }
}

/* ---------- Zeichnen mit D3 ---------- */
function drawDonut({ count, slices: data }) {
  const d3 = window.d3;
  const countLabel = count === 1 ? 'Sprache' : 'Sprachen';
  const size = 220;
  const radius = size / 2;

  // Farben kommen aus CSS-Variablen, passen sich also dem Theme an
  const color = (i) => `var(--chart-${(i % 6) + 1})`;

  const svg = d3
    .select(chart)
    .append('svg')
    .attr('viewBox', `0 0 ${size} ${size}`)
    .attr('role', 'img')
    .attr(
      'aria-label',
      'Sprachanteile: ' + data.map((d) => `${d.name} ${formatPercent(d.percent)}`).join(', ')
    );

  const group = svg.append('g').attr('transform', `translate(${radius}, ${radius})`);

  const pie = d3.pie().value((d) => d.bytes).sort(null).padAngle(0.02);
  const arc = d3.arc().innerRadius(radius * 0.62).outerRadius(radius - 4).cornerRadius(4);
  const arcHover = d3.arc().innerRadius(radius * 0.62).outerRadius(radius).cornerRadius(4);

  group
    .selectAll('path')
    .data(pie(data))
    .join('path')
    .attr('class', 'lang-chart__slice')
    .style('fill', (d, i) => color(i))
    .on('mouseenter', function (event, d) {
      d3.select(this).transition().duration(150).attr('d', arcHover);
      setCenter(formatPercent(d.data.percent), d.data.name);
    })
    .on('mouseleave', function () {
      d3.select(this).transition().duration(150).attr('d', arc);
      setCenter(`${count}`, countLabel);
    })
    // Animation beim Erscheinen: Bogen wächst von 0 auf seine Grösse
    .transition()
    .duration(800)
    .attrTween('d', (d) => {
      const interpolate = d3.interpolate({ startAngle: d.startAngle, endAngle: d.startAngle }, d);
      return (t) => arc(interpolate(t));
    });

  // Text in der Mitte des Rings
  const center = group.append('text').attr('class', 'lang-chart__center').attr('text-anchor', 'middle');
  const centerValue = center.append('tspan').attr('class', 'lang-chart__center-value').attr('x', 0).attr('dy', '0');
  const centerLabel = center.append('tspan').attr('class', 'lang-chart__center-label').attr('x', 0).attr('dy', '1.6em');

  function setCenter(value, label) {
    centerValue.text(value);
    centerLabel.text(label);
  }
  setCenter(`${count}`, countLabel);

  // Legende als HTML-Liste (gut lesbar, auch für Screenreader)
  d3.select(legend)
    .selectAll('li')
    .data(data)
    .join('li')
    .attr('class', 'lang-chart__legend-item')
    .call((li) => {
      li.append('span').attr('class', 'lang-chart__swatch').style('background', (d, i) => color(i));
      li.append('span').attr('class', 'lang-chart__name').text((d) => d.name);
      li.append('span').attr('class', 'lang-chart__percent').text((d) => formatPercent(d.percent));
    });
}

function showMessage(text) {
  chart.replaceChildren();
  legend.replaceChildren();
  const p = document.createElement('p');
  p.className = 'lang-chart__message';
  p.textContent = text;
  chart.append(p);
}

const percentFormatter = new Intl.NumberFormat('de-CH', { maximumFractionDigits: 1 });

function formatPercent(value) {
  return `${percentFormatter.format(value)} %`;
}
