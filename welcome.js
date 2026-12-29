const buttons = document.querySelectorAll("button[data-lang]");

for (const button of buttons) {
  button.onclick = async () => {
    const { lang } = button.dataset;
    await chrome.storage.local.set({ lang });
    const t = translate(lang);
    document.title = t.name;
    document.getElementById("title").textContent = t.ready;
    document.getElementById("steps").hidden = false;
    for (const b of buttons) b.setAttribute("aria-pressed", String(b === button));
  };
}
