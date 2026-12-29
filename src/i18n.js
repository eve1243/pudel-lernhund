const TEXT = {
  de: {
    name: "Pudel-Lernhund",
    badge: "AN",
    breakMinutes: "Pause in Minuten",
    stopWaiting: (s) => `Wirklich aufhören? Du kannst in ${s} s ausschalten.`,
    stopReady: "Wirklich aufhören? Dein Pudel lernt gern weiter.",
    keepGoing: "Weiterlernen",
    stop: "Ausschalten",
    locked: "Entfernen geht erst nach der letzten Runde.",
    rounds: "Runden",
    status: (s, time) => `Runde ${s.round} von ${s.rounds}: ${s.phase === "break" ? "Pause" : "Lernen"} bis ${time}`,
    signals: {
      break: ["Zeit für eine Pause", (s) => `${s.breakMinutes} Min. Pause. Gesperrte Seiten sind so lange offen.`],
      learn: ["Weiter geht's", (s) => `Runde ${s.round} von ${s.rounds} beginnt. Gesperrte Seiten schließen sich gleich.`],
      done: ["Geschafft!", () => "Deine Lernzeit ist vorbei."],
    },
    learning: "Lernmodus",
    minutes: "Lernzeit in Minuten",
    blocked: "Gesperrte Seiten",
    placeholder: "z. B. twitch.tv",
    block: "Sperren",
    blockLabel: "Seite sperren",
    remove: "Entfernen",
    invalid: "Das ist keine gültige Adresse.",
    language: "Sprache",
    count: (n) => (n === 1 ? "1 Ablenkung geschlossen" : `${n} Ablenkungen geschlossen`),
    backTitle: "Zurück ans Lernen",
    backText: "Dein Pudel hat die Seite geschlossen.",
    ready: "Dein Pudel ist bereit",
    step1: "Klicke oben rechts auf das Pudel-Symbol. Siehst du es nicht, öffne zuerst das Würfel-Symbol für Erweiterungen.",
    step2: "Stell Lernzeit, Pause und Runden ein und prüfe die gesperrten Seiten.",
    step3: "Schalte den Lernmodus ein. Offene gesperrte Seiten schließt der Pudel sofort.",
  },
  en: {
    name: "Study Poodle",
    badge: "ON",
    breakMinutes: "Break in minutes",
    stopWaiting: (s) => `Really stop? You can turn it off in ${s} s.`,
    stopReady: "Really stop? Your poodle would love to keep studying.",
    keepGoing: "Keep studying",
    stop: "Turn off",
    locked: "You can remove sites after the last round.",
    rounds: "Rounds",
    status: (s, time) => `Round ${s.round} of ${s.rounds}: ${s.phase === "break" ? "break" : "studying"} until ${time}`,
    signals: {
      break: ["Time for a break", (s) => `${s.breakMinutes} min break. Blocked sites are open until it ends.`],
      learn: ["Back to studying", (s) => `Round ${s.round} of ${s.rounds} starts. Blocked sites will close in a moment.`],
      done: ["You did it!", () => "Your study time is over."],
    },
    learning: "Study mode",
    minutes: "Study time in minutes",
    blocked: "Blocked sites",
    placeholder: "e.g. twitch.tv",
    block: "Block",
    blockLabel: "Block a site",
    remove: "Remove",
    invalid: "That is not a valid address.",
    language: "Language",
    count: (n) => (n === 1 ? "1 distraction closed" : `${n} distractions closed`),
    backTitle: "Back to studying",
    backText: "Your poodle closed that page.",
    ready: "Your poodle is ready",
    step1: "Click the poodle icon at the top right. If you can't see it, open the cube icon for extensions first.",
    step2: "Set your study time, breaks and rounds, and check the blocked sites.",
    step3: "Turn on study mode. The poodle closes a blocked page right away if it is already open.",
  },
};

// Ohne Auswahl gilt die Sprache des Browsers.
async function getLang() {
  const { lang } = await chrome.storage.local.get("lang");
  return TEXT[lang] ? lang : navigator.language.startsWith("de") ? "de" : "en";
}

function translate(lang) {
  const t = TEXT[lang];
  document.documentElement.lang = lang;
  for (const n of document.querySelectorAll("[data-t]")) n.textContent = t[n.dataset.t];
  for (const n of document.querySelectorAll("[data-t-placeholder]")) n.placeholder = t[n.dataset.tPlaceholder];
  for (const n of document.querySelectorAll("[data-t-label]")) n.setAttribute("aria-label", t[n.dataset.tLabel]);
  return t;
}
