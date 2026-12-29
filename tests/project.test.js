const { test } = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const { ROOT, read, load } = require("./load.js");

test("alle Dateien aus Manifest und Seiten sind da", () => {
  const m = JSON.parse(read("manifest.json"));
  const files = [m.background.service_worker, m.action.default_popup, ...m.content_scripts[0].js, ...Object.values(m.icons)];
  for (const name of fs.readdirSync(path.join(ROOT, "src/pages")).filter((f) => f.endsWith(".html"))) {
    for (const [, src] of read("src/pages/" + name).matchAll(/src="([^"]+)"/g)) {
      files.push(src.startsWith("/") ? src.slice(1) : path.join("src/pages", src));
    }
  }
  for (const f of files) assert.ok(fs.existsSync(path.join(ROOT, f)), f);
});

test("Deutsch und Englisch haben dieselben Texte, und jeder benutzte Text existiert", () => {
  const text = load(["src/i18n.js"])("TEXT");
  assert.deepEqual(Object.keys(text.de), Object.keys(text.en));
  for (const page of ["popup", "welcome", "back"]) {
    for (const [, key] of read(`src/pages/${page}.html`).matchAll(/data-t(?:-\w+)?="(\w+)"/g)) assert.ok(text.en[key], key);
  }
});

test("der Hund startet, bevor die Seite fertig geladen ist", () => {
  assert.equal(JSON.parse(read("manifest.json")).content_scripts[0].run_at, "document_start");
});

test("Restzeit auf dem Laptop", () => {
  const formatTime = load(["src/dog/drawing.js", "src/dog/animation.js"])("Poodle.formatTime");
  assert.deepEqual([1_500_000, 61_000, 59_001, 0, -5].map(formatTime), ["25:00", "1:01", "1:00", "0:00", "0:00"]);
});
