importScripts("rules.js");

// Schließt den Tab auch dann, wenn der Hund nicht antwortet.
const FALLBACK_MS = 6000;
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
  if (!s.learning || !isBlocked(tab.url, s.blacklist) || inProgress.has(tabId)) return;

  inProgress.add(tabId);
  setTimeout(() => closeTab(tabId), FALLBACK_MS);
  try {
    // Im Hintergrund geöffnet? Dann greift der Hund aus dem sichtbaren Tab.
    const [active] = await chrome.tabs.query({ windowId: tab.windowId, active: true });
    const runner = active || tab;
    const [tabX, zoom, { mouse }] = await Promise.all([
      estimateTabX(tab),
      chrome.tabs.getZoom(runner.id),
      chrome.storage.session.get("mouse"),
    ]);
    await chrome.tabs.sendMessage(runner.id, { type: "catch", targetId: tabId, tabX, zoom, mouse });
  } catch {
    closeTab(tabId); // Hier kann kein Hund gezeichnet werden.
  }
}

async function closeTab(tabId) {
  if (!inProgress.has(tabId)) return;
  inProgress.delete(tabId);
  const tab = await chrome.tabs.get(tabId).catch(() => null);
  if (!tab) return;
  const s = await getSettings();
  if (!s.learning || !isBlocked(tab.url, s.blacklist)) return;

  const tabX = await estimateTabX(tab);
  // Opera GX führt "GX Corner" als Tab, obwohl es nur ein Knopf ist.
  const siblings = (await chrome.tabs.query({ windowId: tab.windowId }))
    .filter((t) => !t.url?.startsWith("https://gxcorner.games"));
  // Der letzte Tab darf nicht einfach zu, sonst schließt sich das Fenster.
  if (siblings.length === 1) {
    await chrome.tabs.create({ windowId: tab.windowId, url: page("back"), active: true });
  }
  await chrome.tabs.remove(tabId).catch(() => {});
  await chrome.storage.local.set({ caught: s.caught + 1 });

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

chrome.alarms.onAlarm.addListener(async () => {
  const now = Date.now();
  const action = timerAction(await chrome.storage.local.get(["learning", "endsAt", "lastSeen"]), now);
  if (action === "resume") await resume();
  if (action === "finish") await chrome.storage.local.set({ learning: false, endsAt: null, finished: now });
  if (action === "beat") await chrome.storage.local.set({ lastSeen: now });
});

// ---------- Bellen, wenn der Browser zu früh zugeht ----------
let barkUntil = 0;

async function playBark() {
  if (!(await chrome.offscreen.hasDocument())) {
    await chrome.offscreen.createDocument({
      url: page("bark"), reasons: ["AUDIO_PLAYBACK"], justification: "Der Hund bellt.",
    });
  }
  const ok = await chrome.runtime.sendMessage({ type: "play-bark" });
  await chrome.offscreen.closeDocument().catch(() => {});
  return ok === true;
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
  playBark();
}

chrome.windows.onRemoved.addListener(async () => {
  if ((await chrome.windows.getAll({ windowTypes: ["normal"] })).length) return;
  const { learning } = await getSettings();
  if (!learning) return;
  await chrome.storage.local.set({ lastSeen: Date.now(), closedEarly: true });
  // Meist ist Opera weg, bevor der Ton fertig ist. Dann bellt er beim nächsten Start.
  if (await playBark()) await chrome.storage.local.set({ barked: true });
});
// Opera läuft manchmal ohne Fenster weiter; dann gibt es keinen neuen Start.
chrome.windows.onCreated.addListener(checkReturn);
checkReturn();

async function updateBadge() {
  const { learning } = await getSettings();
  chrome.action.setBadgeText({ text: learning ? "AN" : "" });
  chrome.action.setBadgeBackgroundColor({ color: "#3f7d4e" });
}
chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== "local") return;
  if (changes.learning || changes.endsAt) setAlarms();
  if (!(changes.learning || changes.blacklist)) return;
  updateBadge();
  for (const t of await chrome.tabs.query({ active: true })) check(t.id);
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
