// Was der Pudel tut: Tabs fangen, Kopf schütteln, bellen, auf Maus und Einstellungen reagieren.
(() => {
  const { W, H, clamp, wait, easeOutBack, mount, animate } = globalThis.Poodle;
  const { host, dog } = mount();
  const { S, origin, updateVisible, tween } = animate(host, dog);

  const alive = () => !!chrome.runtime?.id;
  const send = (m) => { if (alive()) return chrome.runtime.sendMessage(m).catch(() => null); };
  const phase = (p) => { host.dataset.phase = p; };

  function targetFor(tabX, zoom = 1) {
    // Opera hat links eine Seitenleiste; sie wird aus der Fensterbreite herausgerechnet.
    const sidebar = Math.max(0, outerWidth - innerWidth * zoom);
    const o = origin();
    return { x: clamp((tabX - sidebar) / zoom, 24, innerWidth - 24) - o.x, y: 20 - o.y };
  }
  function aim(tabX, zoom) {
    S.target = targetFor(tabX, zoom);
    S.side = S.target.x < W / 2 ? "left" : "right";
  }

  // Gehen mehrere gesperrte Tabs auf, schließt der Hund alle und schüttelt danach einmal den Kopf.
  const catches = [];
  async function catchTabs() {
    let reaching = false;
    while (catches.length) {
      // Der eigene Tab kommt zuletzt, denn mit ihm verschwindet dieser Hund.
      const other = catches.findIndex((c) => !c.self);
      const [m] = catches.splice(Math.max(0, other), 1);
      const spot = await send({ type: "aim", targetId: m.targetId });
      if (!spot) continue; // Der Tab ist schon zu.
      if (reaching) await moveTo(targetFor(spot.tabX, m.zoom));
      else await reachFor(spot.tabX, m);
      reaching = true;
      await tween(130, (t) => { S.press = t; });
      send({ type: "close", targetId: m.targetId });
      await tween(160, (t) => { S.press = 1 - t; });
      await wait(150);
    }
    if (reaching) await scold();
  }

  async function reachFor(tabX, m) {
    S.busy = true; updateVisible();
    S.mouse = S.mouse || m.mouse || { x: innerWidth / 2, y: 0 };
    aim(tabX, m.zoom);
    phase("maus"); S.look = "mouse"; S.typing = 0;
    await wait(900);
    phase("greifen"); S.look = "tab";
    await tween(700, (t) => { S.reach = t; }, easeOutBack);
  }

  // Die ausgestreckte Pfote wandert direkt zum nächsten Tab.
  async function moveTo(to) {
    const from = S.target;
    await tween(350, (t) => { S.target = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t }; });
  }

  async function scold() {
    phase("zurueck");
    await tween(600, (t) => { S.reach = 1 - t; });
    phase("kopfschuetteln"); S.look = "user";
    await tween(350, (t) => { S.frown = t; });
    await tween(1700, (t) => { S.shake = Math.sin(t * Math.PI * 7) * Math.sin(t * Math.PI) ** 0.5; }, (t) => t);
    S.shake = 0;
    await wait(350);
    await tween(250, (t) => { S.frown = 1 - t; });
    rest();
  }

  async function aftermath(m) {
    S.busy = true; S.typing = 0; S.look = "tab"; S.reach = 1;
    aim(m.tabX, m.zoom); updateVisible();
    await wait(200);
    await scold();
  }

  async function bark() {
    S.busy = true; S.typing = 0; S.look = "user"; updateVisible();
    phase("bellen"); S.message = S.lang === "de" ? "WUFF!" : "WOOF!"; S.frown = 1;
    for (let i = 0; i < 3; i++) {
      await tween(90, (t) => { S.mouthOpen = t; });
      await tween(200, (t) => { S.mouthOpen = 1 - t; });
      await wait(480); // Abstand der Beller in der Aufnahme
    }
    await wait(300);
    rest();
  }

  async function celebrate() {
    S.busy = true; S.typing = 0; S.look = "user"; S.wag = 1; updateVisible();
    phase("fertig"); S.message = S.lang === "de" ? "FERTIG" : "DONE!";
    await wait(5000);
    rest();
  }

  function rest() {
    S.message = ""; S.frown = 0; S.wag = 0; S.mouthOpen = 0;
    S.look = "laptop"; S.typing = 1; S.busy = false;
    phase("tippen"); updateVisible();
  }

  let queue = Promise.resolve();
  function handle(m) {
    if (m?.type === "catch") { catches.push(m); queue = queue.then(catchTabs); }
    if (m?.type === "bark") queue = queue.then(bark);
    if (m?.type === "aftermath") queue = queue.then(() => aftermath(m));
  }

  // ---------- Maus, Verschieben, Einstellungen ----------
  addEventListener("mousemove", (e) => {
    S.mouse = { x: e.clientX, y: e.clientY }; S.mouseInside = true; S.leftTop = 0;
  }, { passive: true, capture: true });
  const shareMouse = () => { if (S.learning && S.mouse) send({ type: "mouse", mouse: S.mouse }); };
  document.documentElement.addEventListener("mouseleave", (e) => {
    S.mouseInside = false;
    if (e.clientY <= 5) {
      S.mouse = { x: e.clientX, y: -40 };
      S.leftTop = performance.now();
    }
    shareMouse();
  });
  addEventListener("mousedown", shareMouse, { passive: true, capture: true });

  let drag = null;
  dog.root.addEventListener("pointerdown", (e) => {
    if (S.busy || e.button) return;
    const o = origin();
    drag = { dx: e.clientX - o.x, dy: e.clientY - o.y };
    dog.root.setPointerCapture(e.pointerId);
    dog.root.style.cursor = "grabbing";
    e.preventDefault();
  });
  dog.root.addEventListener("pointermove", (e) => {
    if (!drag) return;
    S.pos = {
      right: clamp(innerWidth - W - (e.clientX - drag.dx), 0, Math.max(0, innerWidth - W)),
      bottom: clamp(innerHeight - H - (e.clientY - drag.dy), 0, Math.max(0, innerHeight - H)),
    };
  });
  const drop = () => {
    if (!drag) return;
    drag = null;
    dog.root.style.cursor = "grab";
    if (alive()) chrome.storage.local.set({ pos: S.pos });
  };
  dog.root.addEventListener("pointerup", drop);
  dog.root.addEventListener("pointercancel", drop);

  chrome.storage.onChanged.addListener((c, area) => {
    if (area !== "local") return;
    if (c.pos && !drag) S.pos = c.pos.newValue;
    if (c.lang) S.lang = c.lang.newValue;
    if (c.endsAt) S.endsAt = c.endsAt.newValue;
    if (c.finished && document.visibilityState === "visible") queue = queue.then(celebrate);
    if (c.learning) { S.learning = !!c.learning.newValue; updateVisible(); }
  });
  chrome.runtime.onMessage.addListener((m, _sender, reply) => { handle(m); reply(true); });

  chrome.storage.local.get({ learning: false, lang: navigator.language.slice(0, 2), endsAt: null, pos: S.pos }).then(async (s) => {
    S.lang = s.lang; S.learning = s.learning; S.endsAt = s.endsAt; S.pos = s.pos;
    phase("tippen"); updateVisible();
    handle(await send({ type: "hello" }));
  });
})();
