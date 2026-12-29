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

let t = TEXT.en;
async function render() {
  const s = await chrome.storage.local.get(DEFAULTS);
  const lang = await getLang();
  t = translate(lang);
  $("lang").value = lang;
  $("learning").checked = s.learning;
  $("minutes").value = s.minutes;
  $("minutes").disabled = s.learning;
  $("count").textContent = t.count(s.caught);
  $("list").replaceChildren(...s.blacklist.map((site) => {
    const li = document.createElement("li"), b = document.createElement("button");
    li.textContent = site;
    b.textContent = t.remove;
    b.setAttribute("aria-label", `${t.remove}: ${site}`);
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
  $("error").textContent = site ? "" : t.invalid;
  if (!site) return;
  const { blacklist } = await chrome.storage.local.get(DEFAULTS);
  if (!blacklist.includes(site)) await chrome.storage.local.set({ blacklist: [...blacklist, site] });
  $("site").value = "";
};
$("lang").onchange = (e) => chrome.storage.local.set({ lang: e.target.value });
chrome.storage.onChanged.addListener(render);
render();
