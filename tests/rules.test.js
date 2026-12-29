const { test } = require("node:test"), assert = require("node:assert/strict");
const { load } = require("./load.js");

const get = load(["src/rules.js"]);
const [isBlocked, normalizeSite, tabCenterX, timerAction, resumedEnd, nextPhase, startSession, isBlocking, stopState] =
  ["isBlocked", "normalizeSite", "tabCenterX", "timerAction", "resumedEnd", "nextPhase", "startSession", "isBlocking", "stopState"].map(get);

test("sperrt Domain, www und Unterseiten", () => {
  for (const url of ["https://youtube.com/", "https://www.youtube.com/watch?v=1", "http://m.youtube.com/"]) {
    assert.equal(isBlocked(url, ["youtube.com"]), true, url);
  }
});

test("lässt ähnliche und interne Adressen in Ruhe", () => {
  for (const url of ["https://notyoutube.com/", "https://youtube.com.example.org/", "https://example.org/youtube.com", "opera://startpage", "", undefined]) {
    assert.equal(isBlocked(url, ["youtube.com"]), false, String(url));
  }
});

test("Eintrag mit Pfad sperrt nur diesen Bereich", () => {
  const list = ["reddit.com/r/memes"];
  assert.equal(isBlocked("https://www.reddit.com/r/memes", list), true);
  assert.equal(isBlocked("https://www.reddit.com/r/memes/top", list), true);
  assert.equal(isBlocked("https://www.reddit.com/r/memes2", list), false);
  assert.equal(isBlocked("https://www.reddit.com/r/learn", list), false);
});

test("Groß- und Kleinschreibung ist egal", () => {
  assert.equal(isBlocked("https://www.reddit.com/r/Memes/top", ["reddit.com/r/memes"]), true);
  assert.equal(isBlocked("https://www.reddit.com/r/memes", ["reddit.com/r/Memes"]), true);
});

test("Eingaben werden zu Einträgen", () => {
  assert.equal(normalizeSite("https://www.twitch.tv/"), "twitch.tv");
  assert.equal(normalizeSite("twitch.tv/directory/"), "twitch.tv/directory");
  assert.equal(normalizeSite("twitch"), null);
  assert.equal(normalizeSite(""), null);
});

test("Lage des Tabs wächst mit der Nummer und bleibt im Fenster", () => {
  const tabs = Array.from({ length: 20 }, (_, index) => ({ index, pinned: index === 0 }));
  const xs = tabs.map((t) => tabCenterX(t, tabs, 1200));
  assert.ok(xs.every((x, i) => i === 0 || x > xs[i - 1]));
  assert.ok(xs[0] > 0 && xs.at(-1) < 1200);
});

test("Timer: läuft, endet, macht nach einer Pause weiter", () => {
  const now = 1_000_000, on = { learning: true, endsAt: now + 60_000, lastSeen: now - 30_000 };
  assert.equal(timerAction(on, now), "beat");
  assert.equal(timerAction(on, on.endsAt), "finish");
  assert.equal(timerAction({ ...on, lastSeen: now - 600_000 }, now), "resume");
  assert.equal(timerAction({ ...on, learning: false }, now), "none");
  assert.equal(timerAction({ learning: true }, now), "none");
});

test("Restzeit bleibt nach dem Schließen gleich", () => {
  assert.equal(resumedEnd({ endsAt: 10_000, lastSeen: 4_000 }, 50_000), 56_000);
  assert.equal(resumedEnd({ endsAt: 4_000, lastSeen: 10_000 }, 50_000), 51_000);
});

test("Lernen und Pause wechseln sich ab, nach der letzten Runde ist Schluss", () => {
  const settings = { minutes: 25, breakMinutes: 5, rounds: 3 };
  let s = { ...settings, ...startSession(settings, 0) }, now = 0;
  const seen = [];
  while (s.learning) {
    const length = (s.endsAt - now) / 60000;
    seen.push(`${s.phase} ${s.round} ${length} ${isBlocking(s) ? "zu" : "offen"}`);
    now = s.endsAt;
    const next = nextPhase(s, now);
    s = { ...s, ...next.state };
    seen.push(next.signal);
  }
  assert.deepEqual(seen, [
    "learn 1 25 zu", "break", "break 1 5 offen", "learn",
    "learn 2 25 zu", "break", "break 2 5 offen", "learn",
    "learn 3 25 zu", "done",
  ]);
});

test("eine Runde bedeutet: keine Pause", () => {
  assert.equal(nextPhase({ phase: "learn", round: 1, rounds: 1, minutes: 25, breakMinutes: 5 }, 0).signal, "done");
});

test("Ausschalten: erst warten, dann erlaubt, später verfällt die Anfrage", () => {
  const stopAt = 100_000;
  assert.equal(stopState(null, 0), "none");
  assert.equal(stopState(stopAt, stopAt - 1), "waiting");
  assert.equal(stopState(stopAt, stopAt), "ready");
  assert.equal(stopState(stopAt, stopAt + 60_001), "none");
  assert.equal(startSession({ minutes: 25 }, 0).stopAt, null);
});
