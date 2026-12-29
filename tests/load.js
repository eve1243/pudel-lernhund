// Lädt die Dateien der Erweiterung ohne Browser. Sie sind klassische Skripte,
// deshalb laufen sie in einer eigenen Umgebung statt über require().
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const ROOT = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8");

function load(files, globals = {}) {
  const context = vm.createContext({ URL, setTimeout, clearTimeout, console, ...globals });
  for (const file of files) vm.runInContext(read(file), context, { filename: file });
  return (expression) => vm.runInContext(expression, context);
}
module.exports = { ROOT, read, load };
