/**
 * Portfolio – contact.js (ES-Modul)
 * Kontaktformular mit eigener Validierung und Versand per fetch() an Formspree.
 *
 * Ablauf:
 *   1. Jedes Feld wird geprüft, sobald man es verlässt (blur),
 *      und danach bei jeder Eingabe erneut, damit Fehler sofort verschwinden
 *   2. Beim Absenden werden alle Felder geprüft; bei Fehlern springt der
 *      Fokus zum ersten fehlerhaften Feld
 *   3. Sind alle Felder gültig, werden die Daten per fetch() gesendet,
 *      ohne dass die Seite neu lädt
 *   4. Erfolg oder Fehler wird unter dem Button angezeigt
 */

const form = document.getElementById('contact-form');

// Regeln pro Feld: Prüffunktion liefert eine Fehlermeldung oder '' (gültig)
const rules = {
  name: (value) => {
    if (!value) return 'Bitte gib deinen Namen ein.';
    if (value.length < 2) return 'Der Name ist zu kurz.';
    return '';
  },
  email: (value) => {
    if (!value) return 'Bitte gib deine E-Mail-Adresse ein.';
    // einfache, bewusst tolerante Prüfung: etwas@etwas.etwas
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
      return 'Bitte gib eine gültige E-Mail-Adresse ein, z. B. name@beispiel.ch.';
    }
    return '';
  },
  topic: (value) => (value ? '' : 'Bitte wähle ein Anliegen aus.'),
  message: (value) => {
    if (!value) return 'Bitte schreib eine Nachricht.';
    if (value.length < 20) return `Noch ${20 - value.length} Zeichen, mindestens 20 Zeichen.`;
    return '';
  },
};

if (form) init();

function init() {
  const message = form.elements.message;
  const counter = document.getElementById('contact-message-count');

  Object.keys(rules).forEach((name) => {
    const field = form.elements[name];

    // Erst prüfen, wenn das Feld verlassen wird (nicht schon beim ersten Tippen)
    field.addEventListener('blur', () => {
      field.dataset.touched = 'true';
      validateField(field);
    });

    // Danach live nachprüfen, damit der Fehler verschwindet, sobald er behoben ist
    field.addEventListener('input', () => {
      if (field.dataset.touched) validateField(field);
    });
  });

  // Zeichenzähler für die Nachricht
  const updateCounter = () => {
    counter.textContent = `${message.value.length} / ${message.maxLength}`;
  };
  message.addEventListener('input', updateCounter);
  updateCounter();

  form.addEventListener('submit', handleSubmit);
}

function validateField(field) {
  const value = field.value.trim();
  const error = rules[field.name](value);
  const errorElement = document.getElementById(`${field.id}-error`);

  errorElement.textContent = error;
  field.setAttribute('aria-invalid', error ? 'true' : 'false');
  field.classList.toggle('is-invalid', Boolean(error));
  field.classList.toggle('is-valid', !error);

  return !error;
}

async function handleSubmit(event) {
  event.preventDefault(); // Standardversand verhindern, wir senden selbst

  const fields = Object.keys(rules).map((name) => form.elements[name]);
  fields.forEach((field) => (field.dataset.touched = 'true'));

  // Alle Felder prüfen (nicht beim ersten Fehler aufhören), damit alle Fehler sichtbar sind
  const results = fields.map((field) => validateField(field));
  const firstInvalid = fields[results.indexOf(false)];
  if (firstInvalid) {
    setStatus('Bitte korrigiere die markierten Felder.', 'error');
    firstInvalid.focus();
    return;
  }

  // Spam-Schutz: Bots füllen das versteckte Feld aus, Menschen nicht
  if (form.elements._gotcha.value) return;

  const button = form.querySelector('.contact-form__submit');
  button.disabled = true;
  button.textContent = 'Wird gesendet …';
  setStatus('', '');

  try {
    const response = await fetch(form.action, {
      method: 'POST',
      body: new FormData(form),
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) throw new Error(`Status ${response.status}`);

    form.reset();
    fields.forEach((field) => {
      delete field.dataset.touched;
      field.classList.remove('is-valid', 'is-invalid');
      field.removeAttribute('aria-invalid');
    });
    form.elements.message.dispatchEvent(new Event('input')); // Zähler zurücksetzen
    setStatus('Danke für deine Nachricht! Ich melde mich bald bei dir.', 'success');
  } catch (error) {
    console.error('Formular konnte nicht gesendet werden:', error);
    setStatus(
      'Die Nachricht konnte gerade nicht gesendet werden. Bitte versuche es später nochmals oder schreib mir über LinkedIn.',
      'error'
    );
  } finally {
    button.disabled = false;
    button.textContent = 'Nachricht senden';
  }
}

function setStatus(text, type) {
  const status = document.getElementById('contact-status');
  status.textContent = text;
  status.className = `contact-form__status${type ? ` contact-form__status--${type}` : ''}`;
}
