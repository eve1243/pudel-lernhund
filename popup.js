const $ = (id) => document.getElementById(id);
const DEFAULTS = {
  learning: false, caught: 0, minutes: 25,
  blacklist: ["youtube.com", "youtu.be", "instagram.com", "tiktok.com", "netflix.com", "reddit.com"],
};

function normalize(text) {
  try {
    const u = new URL(text.includes("://") ? text : "https://" + text);
    const host = u.hostname.replace(/^www\./, "");
    if (!host.includes(".")) return null;
    return host + u.pathname.replace(/\/+$/, "");
  } catch { return null; }
}

async function render() {
  const s = await chrome.storage.local.get(DEFAULTS);
  $("learning").checked = s.learning;
  $("minutes").value = s.minutes;
  $("minutes").disabled = s.learning;
  $("count").textContent = s.caught === 1 ? "1 Ablenkung geschlossen" : `${s.caught} Ablenkungen geschlossen`;
  $("list").replaceChildren(...s.blacklist.map((site) => {
    const li = document.createElement("li"), b = document.createElement("button");
    li.textContent = site;
    b.textContent = "Entfernen";
    b.setAttribute("aria-label", `${site} entfernen`);
    b.onclick = () => chrome.storage.local.set({ blacklist: s.blacklist.filter((x) => x !== site) });
    li.append(b);
    return li;
  }));
}

const readMinutes = () => Math.min(600, Math.max(1, Math.round(Number($("minutes").value)) || 25));
$("minutes").onchange = () => chrome.storage.local.set({ minutes: readMinutes() });
$("learning").onchange = (e) => {
  const now = Date.now(), minutes = readMinutes();
  chrome.storage.local.set(e.target.checked
    ? { learning: true, minutes, endsAt: now + minutes * 60000, lastSeen: now }
    : { learning: false, endsAt: null });
};
$("form").onsubmit = async (e) => {
  e.preventDefault();
  const site = normalize($("site").value.trim().toLowerCase());
  $("error").textContent = site ? "" : "Das ist keine gültige Adresse.";
  if (!site) return;
  const { blacklist } = await chrome.storage.local.get(DEFAULTS);
  if (!blacklist.includes(site)) await chrome.storage.local.set({ blacklist: [...blacklist, site] });
  $("site").value = "";
};
chrome.storage.onChanged.addListener(render);
render();
