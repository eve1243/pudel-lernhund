importScripts("rules.js", "i18n.js");

// Schließt den Tab auch dann, wenn der Hund nicht antwortet.
const FALLBACK_MS = 6000;
// So viel länger darf jeder weitere Tab warten, wenn mehrere auf einmal aufgehen.
const PER_TAB_MS = 2000;
const inProgress = new Set();
const DOG_FILES = chrome.runtime.getManifest().content_scripts[0].js;

const page = (name) => chrome.runtime.getURL(`src/pages/${name}.html`);
const getSettings = () => chrome.storage.local.get(DEFAULTS);

async function estimateTabX(tab) {
  const [win, tabs] = await Promise.all([
    chrome.windows.get(tab.windowId),
    chrome.tabs.query({ windowId: tab.windowId }),
  ]);
  return tabCenterX(tab, tabs, win.width);
}

async function check(tabId) {
  if (inProgress.has(tabId)) return;
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (!tab) return;
  const s = await getSettings();
  if (!isBlocking(s) || !isBlocked(tab.url, s.blacklist) || inProgress.has(tabId)) return;

  setTimeout(() => closeTab(tabId), FALLBACK_MS + inProgress.size * PER_TAB_MS);
  inProgress.add(tabId);
  try {
    // Im Hintergrund geöffnet? Dann greift der Hund aus dem sichtbaren Tab.
    const [active] = await chrome.tabs.query({ windowId: tab.windowId, active: true });
    const runner = active || tab;
    const [zoom, { mouse }] = await Promise.all([
      chrome.tabs.getZoom(runner.id),
      chrome.storage.session.get("mouse"),
    ]);
    await chrome.tabs.sendMessage(runner.id, { type: "catch", targetId: tabId, self: runner.id === tabId, zoom, mouse });
  } catch {
    closeTab(tabId); // Hier kann kein Hund gezeichnet werden.
  }
}

// Der Hund fragt kurz vor dem Greifen, denn bis dahin können Tabs verrutscht oder zu sein.
async function aimAt(tabId) {
  if (!inProgress.has(tabId)) return null;
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  return tab && { tabX: await estimateTabX(tab) };
}

// Nacheinander zählen, sonst gehen gleichzeitige Treffer verloren.
let counting = Promise.resolve();
function countCaught() {
  counting = counting.then(async () => {
    const { caught } = await getSettings();
    await chrome.storage.local.set({ caught: caught + 1 });
  });
  return counting;
}

async function closeTab(tabId) {
  if (!inProgress.has(tabId)) return;
  inProgress.delete(tabId);
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (!tab) return;
  const s = await getSettings();
  if (!isBlocking(s) || !isBlocked(tab.url, s.blacklist)) return;

  const tabX = await estimateTabX(tab);
  // Opera GX führt "GX Corner" als Tab, obwohl es nur ein Knopf ist.
  const siblings = (await chrome.tabs.query({ windowId: tab.windowId }))
    .filter((t) => !t.url?.startsWith("https://gxcorner.games"));
  // Der letzte Tab darf nicht einfach zu, sonst schließt sich das Fenster.
  if (siblings.length === 1) {
    await chrome.tabs.create({ windowId: tab.windowId, url: page("back"), active: true });
  }
  await chrome.tabs.remove(tabId).catch(() => {});
  await countCaught();

  if (!tab.active) return; // Der Hund ist noch da und macht selbst weiter.
  const [next] = await chrome.tabs.query({ windowId: tab.windowId, active: true });
  if (!next || isBlocked(next.url, s.blacklist)) return;
  const zoom = await chrome.tabs.getZoom(next.id).catch(() => 1);
  const msg = { type: "aftermath", tabX, zoom };
  const delivered = await chrome.tabs.sendMessage(next.id, msg).then(() => true, () => false);
  if (!delivered) {
    // Seite lädt noch: Der Hund holt sich die Nachricht beim Start ab.
    await chrome.storage.session.set({ pending: { tabId: next.id, msg, at: Date.now() } });
  }
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.type === "hello" && sender.tab) {
    (async () => {
      await checkReturn();
      const { pending } = await chrome.storage.session.get("pending");
      if (pending && pending.tabId === sender.tab.id) {
        await chrome.storage.session.remove("pending");
        if (Date.now() - pending.at < 5000) return reply(pending.msg);
      }
      if (sender.tab.active && Date.now() < barkUntil) {
        barkUntil = 0;
        return reply({ type: "bark" });
      }
      reply(null);
      check(sender.tab.id);
    })();
    return true;
  }
  if (msg.type === "aim") {
    aimAt(msg.targetId).then(reply, () => reply(null));
    return true;
  }
  if (msg.type === "close") closeTab(msg.targetId);
  if (msg.type === "mouse") chrome.storage.session.set({ mouse: msg.mouse });
});

chrome.tabs.onUpdated.addListener((tabId, info) => {
  if (info.status === "complete") check(tabId);
});
chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (tab && tab.status === "complete") check(tabId);
});
chrome.tabs.onRemoved.addListener((tabId) => inProgress.delete(tabId));

// ---------- Timer ----------
async function setAlarms() {
  const { learning, endsAt } = await chrome.storage.local.get(["learning", "endsAt"]);
  await chrome.alarms.clearAll();
  if (!learning || !endsAt) return;
  chrome.alarms.create("end", { when: endsAt });
  chrome.alarms.create("beat", { periodInMinutes: 0.5 });
}

// War der Browser zu, läuft der Timer dort weiter, wo er aufgehört hat.
let resuming = null;
function resume() {
  resuming ??= (async () => {
    const { learning, endsAt, lastSeen } = await chrome.storage.local.get(["learning", "endsAt", "lastSeen"]);
    const now = Date.now();
    if (learning && endsAt && lastSeen) {
      await chrome.storage.local.set({ endsAt: resumedEnd({ endsAt, lastSeen }, now), lastSeen: now });
    }
  })().finally(() => { resuming = null; });
  return resuming;
}

// Lernen und Pause wechseln sich ab. Jeder Wechsel meldet sich mit Ton,
// Benachrichtigung und dem Hund auf der Seite.
async function switchPhase(now) {
  const { signal, state } = nextPhase(await getSettings(), now);
  await chrome.storage.local.set({ ...state, signal: { kind: signal, at: now } });
  playSound(signal);
  const [title, message] = TEXT[await getLang()].signals[signal];
  chrome.notifications.create("signal", {
    type: "basic", iconUrl: chrome.runtime.getURL("assets/icons/128.png"),
    title, message: message(await getSettings()),
  });
}

chrome.alarms.onAlarm.addListener(async () => {
  const now = Date.now();
  const action = timerAction(await getSettings(), now);
  if (action === "resume") await resume();
  if (action === "finish") await switchPhase(now);
  if (action === "beat") await chrome.storage.local.set({ lastSeen: now });
});

// ---------- Bellen, wenn der Browser zu früh zugeht ----------
let barkUntil = 0;

// Ein Ton nach dem anderen, weil sie sich eine unsichtbare Seite teilen.
let sounds = Promise.resolve(false);
function playSound(name) {
  sounds = sounds.catch(() => {}).then(async () => {
    if (!(await chrome.offscreen.hasDocument())) {
      await chrome.offscreen.createDocument({
        url: page("sound"), reasons: ["AUDIO_PLAYBACK"], justification: "Bellen und Signaltöne.",
      });
    }
    const ok = await chrome.runtime.sendMessage({ type: "play", name });
    await chrome.offscreen.closeDocument().catch(() => {});
    return ok === true;
  });
  return sounds;
}

// Läuft bei jedem Start und jedem neuen Fenster, tut aber nur etwas,
// wenn Opera vorher mitten in der Lernzeit geschlossen wurde.
let returning = null;
function checkReturn() {
  returning ??= barkOnReturn().finally(() => { returning = null; });
  return returning;
}

async function barkOnReturn() {
  const { learning, barked, closedEarly } = await chrome.storage.local.get(["learning", "barked", "closedEarly"]);
  if (!closedEarly) return;
  await chrome.storage.local.set({ barked: false, closedEarly: false });
  if (!learning) return;
  await resume();
  setAlarms();
  if (barked) return;
  barkUntil = Date.now() + 15000;
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (tab) chrome.tabs.sendMessage(tab.id, { type: "bark" }).then(() => { barkUntil = 0; }, () => {});
  playSound("bark");
}

chrome.windows.onRemoved.addListener(async () => {
  if ((await chrome.windows.getAll({ windowTypes: ["normal"] })).length) return;
  const s = await getSettings();
  if (!s.learning) return;
  // In der Pause darf man Opera schließen, ohne dass der Hund bellt.
  await chrome.storage.local.set({ lastSeen: Date.now(), closedEarly: isBlocking(s) });
  if (!isBlocking(s)) return;
  // Meist ist Opera weg, bevor der Ton fertig ist. Dann bellt er beim nächsten Start.
  if (await playSound("bark")) await chrome.storage.local.set({ barked: true });
});
// Opera läuft manchmal ohne Fenster weiter; dann gibt es keinen neuen Start.
chrome.windows.onCreated.addListener(checkReturn);
checkReturn();

async function updateBadge() {
  const s = await getSettings();
  const onBreak = s.learning && !isBlocking(s);
  chrome.action.setBadgeText({ text: !s.learning ? "" : onBreak ? "Zzz" : TEXT[await getLang()].badge });
  chrome.action.setBadgeBackgroundColor({ color: onBreak ? "#a35f12" : "#3f7d4e" });
}
const GRACE_MS = 5000;
async function checkActiveTabs() {
  for (const t of await chrome.tabs.query({ active: true })) check(t.id);
}
chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== "local") return;
  if (changes.learning || changes.endsAt) setAlarms();
  if (changes.learning || changes.phase || changes.lang) updateBadge();
  if (changes.learning || changes.blacklist) checkActiveTabs();
  // Nach der Pause bleibt kurz Zeit, bevor offene gesperrte Seiten zugehen.
  else if (changes.phase) setTimeout(checkActiveTabs, GRACE_MS);
});
chrome.runtime.onStartup.addListener(() => {
  updateBadge();
  setAlarms();
});
chrome.runtime.onInstalled.addListener(async ({ reason }) => {
  if (reason === "install") chrome.tabs.create({ url: page("welcome") });
  updateBadge();
  setAlarms();
  // Schon offene Seiten bekommen den Hund ohne Neuladen.
  for (const t of await chrome.tabs.query({ url: ["http://*/*", "https://*/*"] })) {
    chrome.scripting.executeScript({ target: { tabId: t.id }, files: DOG_FILES }).catch(() => {});
  }
});
