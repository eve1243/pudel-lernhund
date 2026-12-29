// Gemeinsame Regeln ohne Browser-Zugriff, für background.js und die Einstellungen.
const DEFAULTS = {
  learning: false,
  caught: 0,
  minutes: 25,
  blacklist: ["youtube.com", "youtu.be", "instagram.com", "tiktok.com", "netflix.com", "reddit.com"],
};

// ---------- Blacklist ----------
// Macht aus einer Eingabe einen Eintrag wie "reddit.com/r/memes", sonst null.
function normalizeSite(text) {
  try {
    const u = new URL(text.includes("://") ? text : "https://" + text);
    const host = u.hostname.replace(/^www\./, "");
    if (!host.includes(".")) return null;
    return host + u.pathname.replace(/\/+$/, "");
  } catch { return null; }
}

function isBlocked(url, list) {
  let u;
  try { u = new URL(url); } catch { return false; }
  if (!/^https?:$/.test(u.protocol)) return false;
  const host = u.hostname.replace(/^www\./, ""), pathname = u.pathname.toLowerCase();
  return list.some((entry) => {
    const [domain, ...rest] = entry.toLowerCase().split("/");
    if (host !== domain && !host.endsWith("." + domain)) return false;
    const path = "/" + rest.join("/");
    return path === "/" || pathname === path || pathname.startsWith(path + "/");
  });
}

// ---------- Lage des Tabs ----------
// Browser verraten nicht, wo ein Tab liegt. Das hier ist eine Schätzung
// aus Fensterbreite, Tab-Nummer und Anzahl der Tabs (in Bildschirm-Pixeln).
function tabCenterX(tab, tabs, windowWidth) {
  const LEFT = 50, RIGHT = 190, PINNED = 42, MAX = 240;
  const pinned = tabs.filter((t) => t.pinned).length;
  const normal = Math.max(1, tabs.length - pinned);
  const width = Math.min(MAX, (windowWidth - LEFT - RIGHT - pinned * PINNED) / normal);
  if (tab.pinned) return LEFT + (tab.index + 0.5) * PINNED;
  return LEFT + pinned * PINNED + (tab.index - pinned + 0.5) * width;
}

// ---------- Timer ----------
const PAUSE_MS = 120000;

// Was ist beim Weckruf zu tun? "resume": Browser war zu oder Computer im Ruhezustand.
function timerAction({ learning, endsAt, lastSeen }, now) {
  if (!learning || !endsAt) return "none";
  if (lastSeen && now - lastSeen > PAUSE_MS) return "resume";
  return now >= endsAt - 500 ? "finish" : "beat";
}

// Neues Ende, wenn die Restzeit nach einer Unterbrechung weiterläuft.
function resumedEnd({ endsAt, lastSeen }, now) {
  return now + Math.max(1000, endsAt - lastSeen);
}
