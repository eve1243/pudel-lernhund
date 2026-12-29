const $ = (id) => document.getElementById(id);

const NUMBERS = ["minutes", "breakMinutes", "rounds"];
let t = TEXT.en;
async function render() {
  const s = await chrome.storage.local.get(DEFAULTS);
  const lang = await getLang();
  t = translate(lang);
  $("lang").value = lang;
  $("learning").checked = s.learning;
  for (const id of NUMBERS) $(id).value = s[id];
  $("numbers").hidden = s.learning;
  $("locked").hidden = !s.learning;
  const end = new Date(s.endsAt).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
  $("status").textContent = s.learning && s.endsAt ? t.status(s, end) : "";
  $("count").textContent = t.count(s.caught);
  current = s;
  renderStop();
  $("list").replaceChildren(...s.blacklist.map((site) => {
    const li = document.createElement("li"), b = document.createElement("button");
    li.textContent = site;
    if (s.learning) return li; // Schummelschutz: hinzufügen ja, entfernen nein.
    b.textContent = t.remove;
    b.setAttribute("aria-label", `${t.remove}: ${site}`);
    b.onclick = () => chrome.storage.local.set({ blacklist: s.blacklist.filter((x) => x !== site) });
    li.append(b);
    return li;
  }));
}

const readNumber = (id) => {
  const { min, max, value } = $(id);
  return Math.min(max, Math.max(min, Math.round(Number(value)) || DEFAULTS[id]));
};
for (const id of NUMBERS) $(id).onchange = () => chrome.storage.local.set({ [id]: readNumber(id) });

// Aufhören dauert beim Lernen einen Moment, in der Pause nicht.
let current = DEFAULTS;
function renderStop() {
  const now = Date.now(), state = isBlocking(current) ? stopState(current.stopAt, now) : "none";
  $("stopBox").hidden = state === "none";
  $("stop").disabled = state !== "ready";
  $("stopText").textContent = state === "waiting"
    ? t.stopWaiting(Math.ceil((current.stopAt - now) / 1000))
    : t.stopReady;
}
setInterval(renderStop, 250);

const stopSession = () => chrome.storage.local.set({ learning: false, phase: "learn", endsAt: null, stopAt: null });
$("learning").onchange = (e) => {
  if (e.target.checked) {
    const numbers = Object.fromEntries(NUMBERS.map((id) => [id, readNumber(id)]));
    chrome.storage.local.set({ ...numbers, ...startSession(numbers, Date.now()) });
  } else if (!isBlocking(current)) {
    stopSession();
  } else {
    e.target.checked = true;
    if (stopState(current.stopAt, Date.now()) === "none") {
      chrome.storage.local.set({ stopAt: Date.now() + STOP_WAIT_MS });
    }
  }
};
$("keepGoing").onclick = () => chrome.storage.local.set({ stopAt: null });
$("stop").onclick = () => { if (stopState(current.stopAt, Date.now()) === "ready") stopSession(); };
$("form").onsubmit = async (e) => {
  e.preventDefault();
  const site = normalizeSite($("site").value.trim().toLowerCase());
  $("error").textContent = site ? "" : t.invalid;
  if (!site) return;
  const { blacklist } = await chrome.storage.local.get(DEFAULTS);
  if (!blacklist.includes(site)) await chrome.storage.local.set({ blacklist: [...blacklist, site] });
  $("site").value = "";
};
$("lang").onchange = (e) => chrome.storage.local.set({ lang: e.target.value });
chrome.storage.onChanged.addListener(render);
render();
