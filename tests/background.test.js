// Prüft background.js mit einem nachgebauten Browser.
const { test } = require("node:test"), assert = require("node:assert/strict");
const { load, read } = require("./load.js");

const settle = () => new Promise((r) => setTimeout(r, 20));

function start({ tabs, local = {}, dogAnswers = true, windows = [{}] }) {
  const events = {}, sent = [], created = [], timers = [], badge = {}, notes = [], sounds = [];
  const store = { local: { learning: true, blacklist: ["blocked.test"], ...local }, session: {} };
  const event = (name) => ({ addListener: (f) => (events[name] ??= []).push(f) });
  const area = (name) => ({
    async get(keys) {
      const data = store[name];
      if (typeof keys === "string") keys = [keys];
      if (Array.isArray(keys)) return Object.fromEntries(keys.filter((k) => k in data).map((k) => [k, data[k]]));
      return { ...keys, ...data };
    },
    async set(values) { Object.assign(store[name], values); },
    async remove(key) { delete store[name][key]; },
  });
  const chrome = {
    runtime: {
      getURL: (p) => "ext://" + p, getManifest: () => JSON.parse(read("manifest.json")),
      onMessage: event("message"), onStartup: event("startup"), onInstalled: event("installed"),
      sendMessage: async (m) => { sounds.push(m.name); return true; },
    },
    storage: { local: area("local"), session: area("session"), onChanged: event("changed") },
    tabs: {
      async get(id) { const t = tabs.find((x) => x.id === id); if (!t) throw new Error("weg"); return t; },
      query: async (q) => tabs.filter((t) => !q.active || t.active),
      getZoom: async () => 1,
      async sendMessage(id, msg) { if (!dogAnswers) throw new Error("kein Hund"); sent.push({ id, ...msg }); return true; },
      async create({ url }) { created.push(url); for (const t of tabs) t.active = false; tabs.push({ id: 99, index: tabs.length, windowId: 1, active: true, url }); },
      async remove(id) {
        const [gone] = tabs.splice(tabs.findIndex((t) => t.id === id), 1);
        if (gone.active && tabs[0]) tabs[0].active = true;
      },
      onUpdated: event("updated"), onActivated: event("activated"), onRemoved: event("removed"),
    },
    windows: { get: async () => ({ width: 1200 }), getAll: async () => windows, onRemoved: event("windowRemoved"), onCreated: event("windowCreated") },
    alarms: { create() {}, clearAll: async () => {}, onAlarm: event("alarm") },
    action: { setBadgeText({ text }) { badge.text = text; }, setBadgeBackgroundColor() {} },
    offscreen: { hasDocument: async () => true, closeDocument: async () => {} },
    notifications: { create: (_id, n) => notes.push(n.title) },
    scripting: { executeScript: async () => {} },
  };
  // Sicherungs-Timer werden nur notiert, damit der Testlauf nicht wartet.
  load(["src/rules.js", "src/i18n.js", "src/background.js"], {
    chrome, importScripts() {}, navigator: { language: "de" }, setTimeout: (_f, ms) => timers.push(ms),
  });
  const fire = async (name, ...args) => { for (const f of events[name]) f(...args); await settle(); };
  const ask = async (msg) => { let answer; await fire("message", msg, {}, (a) => { answer = a; }); return answer; };
  return { tabs, store, sent, created, timers, badge, notes, sounds, fire, ask };
}
const tab = (id, url, active = false) => ({ id, index: id - 1, windowId: 1, url, active, pinned: false, status: "complete" });

test("gesperrter Tab: erst greift der Hund, dann wird geschlossen", async () => {
  const b = start({ tabs: [tab(1, "https://lernen.test/"), tab(2, "https://blocked.test/", true)] });
  await b.fire("updated", 2, { status: "complete" });
  assert.deepEqual([b.sent[0].type, b.sent[0].id, b.sent[0].targetId], ["catch", 2, 2]);
  assert.equal(b.tabs.length, 2);
  await b.fire("message", { type: "close", targetId: 2 }, {}, () => {});
  assert.deepEqual(b.tabs.map((t) => t.id), [1]);
  assert.deepEqual([b.sent[1].type, b.sent[1].id], ["aftermath", 1]);
  assert.equal(b.store.local.caught, 1);
});

test("im Hintergrund geöffnet: der Hund im sichtbaren Tab greift", async () => {
  const b = start({ tabs: [tab(1, "https://lernen.test/", true), tab(2, "https://blocked.test/")] });
  await b.fire("updated", 2, { status: "complete" });
  assert.deepEqual([b.sent[0].id, b.sent[0].targetId], [1, 2]);
});

test("ohne Hund auf der Seite wird direkt geschlossen", async () => {
  const b = start({ dogAnswers: false, tabs: [tab(1, "opera://startpage"), tab(2, "https://blocked.test/", true)] });
  await b.fire("updated", 2, { status: "complete" });
  assert.deepEqual(b.tabs.map((t) => t.id), [1]);
});

test("Lernmodus aus oder erlaubte Seite: nichts passiert", async () => {
  const off = start({ local: { learning: false }, tabs: [tab(1, "https://blocked.test/", true)] });
  await off.fire("updated", 1, { status: "complete" });
  const ok = start({ tabs: [tab(1, "https://lernen.test/", true)] });
  await ok.fire("updated", 1, { status: "complete" });
  assert.deepEqual([off.sent, ok.sent, off.tabs.length, ok.tabs.length], [[], [], 1, 1]);
});

test("eine Seite kann keine erlaubten Tabs schließen lassen", async () => {
  const b = start({ tabs: [tab(1, "https://lernen.test/", true)] });
  await b.fire("message", { type: "close", targetId: 1 }, {}, () => {});
  assert.equal(b.tabs.length, 1);
});

test("letzter Tab: vorher öffnet sich die Hinweisseite, GX Corner zählt nicht", async () => {
  const b = start({ tabs: [tab(1, "https://gxcorner.games/"), tab(2, "https://blocked.test/", true)] });
  await b.fire("updated", 2, { status: "complete" });
  await b.fire("message", { type: "close", targetId: 2 }, {}, () => {});
  assert.deepEqual(b.created, ["ext://src/pages/back.html"]);
});

test("Timer-Ende schaltet den Lernmodus aus", async () => {
  const now = Date.now();
  const b = start({ tabs: [], local: { rounds: 1, endsAt: now - 10, lastSeen: now - 1000 } });
  await b.fire("alarm", { name: "end" });
  assert.equal(b.store.local.learning, false);
  assert.deepEqual([b.store.local.signal.kind, b.notes, b.sounds], ["done", ["Geschafft!"], ["done"]]);
});

test("mehrere gesperrte Tabs: jeder weitere bekommt mehr Zeit, alle werden gezählt", async () => {
  const b = start({ tabs: [tab(1, "https://lernen.test/", true), ...[2, 3, 4].map((id) => tab(id, "https://blocked.test/"))] });
  for (const id of [2, 3, 4]) await b.fire("updated", id, { status: "complete" });
  assert.ok(b.timers[0] < b.timers[1] && b.timers[1] < b.timers[2]);
  await Promise.all([2, 3, 4].map((targetId) => b.fire("message", { type: "close", targetId }, {}, () => {})));
  assert.equal(b.tabs.length, 1);
  assert.equal(b.store.local.caught, 3);
});

test("der Hund erfährt, wo der Tab gerade liegt und ob er noch offen ist", async () => {
  const b = start({ tabs: [tab(1, "https://lernen.test/", true), tab(2, "https://blocked.test/")] });
  await b.fire("updated", 2, { status: "complete" });
  assert.ok((await b.ask({ type: "aim", targetId: 2 })).tabX > 0);
  await b.fire("message", { type: "close", targetId: 2 }, {}, () => {});
  assert.equal(await b.ask({ type: "aim", targetId: 2 }), null);
});

test("Symbol zeigt AN oder ON je nach Sprache", async () => {
  const b = start({ tabs: [], local: { lang: "en" } });
  await b.fire("changed", { lang: { newValue: "en" } }, "local");
  assert.equal(b.badge.text, "ON");
  b.store.local.lang = "de";
  await b.fire("changed", { lang: { newValue: "de" } }, "local");
  assert.equal(b.badge.text, "AN");
});

test("Pause: Signal kommt, gesperrte Seiten bleiben offen, danach geht es weiter", async () => {
  const now = Date.now();
  const b = start({ tabs: [tab(1, "https://blocked.test/", true)], local: { endsAt: now - 10, lastSeen: now - 1000 } });
  await b.fire("alarm", { name: "end" });
  assert.deepEqual([b.store.local.phase, b.store.local.learning, b.sounds, b.notes], ["break", true, ["break"], ["Zeit für eine Pause"]]);
  await b.fire("updated", 1, { status: "complete" });
  assert.deepEqual([b.sent, b.tabs.length], [[], 1]);

  b.store.local.endsAt = Date.now() - 10;
  await b.fire("alarm", { name: "end" });
  assert.deepEqual([b.store.local.phase, b.store.local.round, b.sounds.at(-1)], ["learn", 2, "learn"]);
  await b.fire("updated", 1, { status: "complete" });
  assert.equal(b.sent[0].type, "catch");
});

test("Opera schließen: beim Lernen bellt er, in der Pause nicht", async () => {
  for (const [phase, expected] of [["learn", ["bark"]], ["break", []]]) {
    const b = start({ tabs: [], windows: [], local: { phase, endsAt: Date.now() + 60_000 } });
    await b.fire("windowRemoved", 1);
    assert.deepEqual(b.sounds, expected, phase);
    assert.equal(b.store.local.closedEarly, phase === "learn");
  }
});
