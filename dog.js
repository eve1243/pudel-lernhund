(() => {
  const HOST_ID = "pudel-lernhund";
  document.getElementById(HOST_ID)?.remove();

  const C = { line: "#3b2114", dark: "#6a3d24", fur: "#8f5835", light: "#a96d45", muzzle: "#c08a5e" };
  const W = 200, H = 214;
  const SHOULDER = { left: { x: 60, y: 136 }, right: { x: 140, y: 136 } };
  const REST = { left: { x: 80, y: 157 }, right: { x: 120, y: 157 } };

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  const easeOutBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

  // ---------- Zeichnen ----------
  // Elemente einzeln erzeugen: innerHTML ist auf Seiten wie YouTube gesperrt.
  function el(parent, tag, attrs = {}) {
    const n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    parent.appendChild(n);
    return n;
  }
  // Lockiges Fell: viele Kreise mit gemeinsamer Kontur und kleinen Kringeln.
  function fluff(parent, circles, fill, curl = C.dark) {
    for (const [x, y, r] of circles) el(parent, "circle", { cx: x, cy: y, r: r + 2.5, fill: C.line });
    for (const [x, y, r] of circles) el(parent, "circle", { cx: x, cy: y, r, fill });
    for (const [x, y, r] of circles) {
      const q = r * 0.42;
      el(parent, "path", {
        d: `M${x - q} ${y + q * 0.4}a${q} ${q} 0 1 1 ${q * 1.5} ${q * 0.7}`,
        fill: "none", stroke: curl, "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0.55,
      });
    }
  }

  function buildDog(svg) {
    const root = el(svg, "g");
    const d = { root };

    d.tail = el(root, "g");
    el(d.tail, "path", { d: "M150 182Q172 176 174 160", fill: "none", stroke: C.line, "stroke-width": 11, "stroke-linecap": "round" });
    el(d.tail, "path", { d: "M150 182Q172 176 174 160", fill: "none", stroke: C.fur, "stroke-width": 6, "stroke-linecap": "round" });
    fluff(d.tail, [[172, 152, 9], [181, 146, 8], [173, 141, 8]], C.light);

    fluff(root, [[70, 140, 17], [130, 140, 17], [62, 164, 18], [138, 164, 18], [78, 182, 20], [122, 182, 20], [100, 150, 32], [100, 176, 28]], C.fur);
    fluff(root, [[88, 128, 11], [112, 128, 11], [100, 138, 12]], C.light);

    // Hinterpfoten
    for (const x of [48, 152]) {
      fluff(root, [[x - 8, 190, 11], [x + 8, 190, 11], [x, 184, 12]], C.light);
      el(root, "ellipse", { cx: x, cy: 201, rx: 17, ry: 9, fill: C.fur, stroke: C.line, "stroke-width": 2.5 });
      for (const o of [-5, 5]) el(root, "path", { d: `M${x + o} 202v6`, stroke: C.line, "stroke-width": 2, "stroke-linecap": "round" });
    }

    // Laptop auf dem Schoß, Bildschirm zeigt zum Hund
    el(root, "path", { d: "M64 150H136L142 172H58Z", fill: "#c9ced6", stroke: "#2c313a", "stroke-width": 2.5, "stroke-linejoin": "round" });
    for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) {
      el(root, "rect", { x: 67 - r + k * (7.4 + r * 0.25), y: 153 + r * 5.6, width: 5.6, height: 3.8, rx: 1, fill: "#4a515e" });
    }
    el(root, "path", { d: "M58 172H142L150 205Q150 208 147 208H53Q50 208 50 205Z", fill: "#8e97a5", stroke: "#2c313a", "stroke-width": 2.5, "stroke-linejoin": "round" });
    el(root, "path", { d: "M61 175H139L140 179H60Z", fill: "#aeb6c2" });
    // Timer
    el(root, "rect", { x: 65, y: 181, width: 70, height: 23, rx: 4, fill: "#16211b", stroke: "#2c313a", "stroke-width": 2 });
    d.timer = el(root, "text", {
      x: 100, y: 199, "text-anchor": "middle", fill: "#8df0a8",
      "font-family": "Consolas, monospace", "font-weight": 700, "font-size": 19,
    });

    // Kopf
    d.head = el(root, "g");
    d.earL = el(d.head, "g");
    fluff(d.earL, [[57, 66, 13], [49, 80, 15], [47, 96, 15], [55, 108, 12]], C.dark, C.line);
    d.earR = el(d.head, "g");
    fluff(d.earR, [[143, 66, 13], [151, 80, 15], [153, 96, 15], [145, 108, 12]], C.dark, C.line);
    el(d.head, "ellipse", { cx: 100, cy: 80, rx: 40, ry: 37, fill: C.fur, stroke: C.line, "stroke-width": 2.5 });
    d.top = el(d.head, "g");
    fluff(d.top, [[70, 44, 14], [130, 44, 14], [79, 29, 15], [121, 29, 15], [100, 21, 17], [86, 44, 14], [114, 44, 14], [100, 40, 16]], C.light);

    d.face = el(d.head, "g");
    fluff(d.face, [[89, 102, 11], [111, 102, 11], [100, 108, 10]], C.muzzle, C.fur);
    el(d.face, "ellipse", { cx: 100, cy: 100, rx: 15, ry: 11, fill: C.muzzle });
    d.mouth = el(d.face, "path", { fill: "none", stroke: C.line, "stroke-width": 2.4, "stroke-linecap": "round" });
    d.bark = el(d.face, "ellipse", { cx: 100, cy: 108, rx: 7.5, ry: 0, fill: "#7a2430", stroke: C.line, "stroke-width": 2.2, opacity: 0 });
    el(d.face, "ellipse", { cx: 100, cy: 94, rx: 7.5, ry: 5.5, fill: "#24130c" });
    el(d.face, "ellipse", { cx: 97.5, cy: 92, rx: 2.4, ry: 1.4, fill: "#fff", opacity: 0.6 });

    d.eyes = [83, 117].map((x) => {
      const g = el(d.face, "g", { transform: `translate(${x} 77)` });
      const e = { open: el(g, "g") };
      el(e.open, "ellipse", { rx: 10, ry: 11, fill: "#fff", stroke: C.line, "stroke-width": 2.2 });
      e.pupil = el(e.open, "g");
      el(e.pupil, "circle", { r: 6.2, fill: "#2a150b" });
      el(e.pupil, "circle", { cx: -2, cy: -2.4, r: 2, fill: "#fff" });
      return e;
    });
    d.brows = [83, 117].map(() => el(d.face, "path", { d: "M-7 0Q0 -4 7 0", fill: "none", stroke: C.line, "stroke-width": 3.4, "stroke-linecap": "round" }));

    // Vorderbeine liegen ganz vorne, damit sie sich über die Seite dehnen können
    d.arms = {};
    for (const side of ["left", "right"]) {
      const g = el(root, "g");
      const a = { g };
      a.outline = el(g, "path", { fill: "none", stroke: C.line, "stroke-linecap": "round" });
      a.fill = el(g, "path", { fill: "none", stroke: C.fur, "stroke-linecap": "round" });
      a.paw = el(g, "g");
      fluff(a.paw, [[-7, -7, 6], [7, -7, 6], [0, -9, 7]], C.light);
      el(a.paw, "ellipse", { rx: 10, ry: 8, fill: C.fur, stroke: C.line, "stroke-width": 2.3 });
      a.toes = [-6.5, 0, 6.5].map((x) => {
        const t = el(a.paw, "g");
        el(t, "ellipse", { cx: x, cy: 7, rx: 3.6, ry: 4.6, fill: C.light, stroke: C.line, "stroke-width": 1.9 });
        return t;
      });
      d.arms[side] = a;
    }
    return d;
  }

  const host = document.createElement("div");
  host.id = HOST_ID;
  host.style.cssText = "all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483647;display:none";
  const svg = el(host.attachShadow({ mode: "closed" }), "svg", { width: "100%", height: "100%" });
  svg.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none";
  const dog = buildDog(svg);
  dog.root.style.cssText = "pointer-events:all;cursor:grab;touch-action:none";
  document.documentElement.appendChild(host);

  // ---------- Zustand ----------
  const S = {
    learning: false, busy: false,
    pos: { right: 24, bottom: 8 },
    look: "laptop", eye: { x: 0, y: 5 },
    typing: 1, lid: 0.3, frown: 0, shake: 0,
    side: "left", reach: 0, press: 0, target: { x: 0, y: 0 },
    mouse: null, nextBlink: 2000,
    lang: "en", endsAt: null, message: "", mouthOpen: 0, wag: 0, leftTop: 0,
  };
  const origin = () => ({
    x: clamp(innerWidth - W - S.pos.right, 0, Math.max(0, innerWidth - W)),
    y: clamp(innerHeight - H - S.pos.bottom, 0, Math.max(0, innerHeight - H)),
  });

  // Geht die Maus nach oben zu den Tabs, schaut der Hund ihr hinterher.
  // Oberhalb der Seite ist sie unsichtbar; dann zählt kurz die letzte Stelle.
  const TAB_ZONE = 140;
  function watchingMouse() {
    if (S.busy || !S.mouse) return false;
    if (S.leftTop) return performance.now() - S.leftTop < 6000;
    return S.mouse.y < TAB_ZONE && S.mouseInside;
  }
  const timeLeft = () => {
    const s = Math.max(0, Math.ceil((S.endsAt - Date.now()) / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  };

  function eyeGoal(o) {
    let p = null;
    if (S.look === "mouse") p = S.mouse;
    if (S.look === "tab") p = { x: o.x + S.target.x, y: o.y + S.target.y };
    if (p) {
      const dx = p.x - (o.x + 100), dy = p.y - (o.y + 77), n = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, n / 60);
      return { x: (dx / n) * 4.4 * k, y: (dy / n) * 5 * k };
    }
    return S.look === "user" ? { x: 0, y: 0 } : { x: Math.sin(performance.now() / 700) * 1.6, y: 5 };
  }

  function drawArm(side, now) {
    const a = dog.arms[side], sh = SHOULDER[side], sign = side === "left" ? -1 : 1;
    const reach = side === S.side ? S.reach : 0;
    const phase = now / 95 + (side === "left" ? 0 : 2.1);
    const rest = {
      x: REST[side].x + Math.sin(now / 420 + sign) * 5 * S.typing,
      y: REST[side].y - Math.max(0, Math.sin(phase)) * 5 * S.typing,
    };
    const end = { x: lerp(rest.x, S.target.x, reach), y: lerp(rest.y, S.target.y, reach) };
    const dx = end.x - sh.x, dy = end.y - sh.y, len = Math.hypot(dx, dy) || 1;
    // Beim Dehnen wird das Bein dünner und schwingt leicht.
    const bend = lerp(-12, Math.min(60, len * 0.12), clamp(reach, 0, 1)) * sign + Math.sin(now / 60) * 3 * clamp(reach, 0, 1);
    const cx = (sh.x + end.x) / 2 + (dy / len) * bend, cy = (sh.y + end.y) / 2 - (dx / len) * bend;
    const path = `M${sh.x} ${sh.y}Q${cx} ${cy} ${end.x} ${end.y}`;
    const w = lerp(17, 14, clamp(len / 400, 0, 1));
    a.outline.setAttribute("d", path); a.outline.setAttribute("stroke-width", w + 5);
    a.fill.setAttribute("d", path); a.fill.setAttribute("stroke-width", w);

    let ang = (Math.atan2(end.y - cy, end.x - cx) * 180) / Math.PI - 90;
    ang = side === "left" ? ((ang % 360) + 360) % 360 : -(((-ang % 360) + 360) % 360);
    const rot = ang * clamp(reach * 2.5, 0, 1);
    const size = 1 + clamp(reach, 0, 1) * 0.9, sq = side === S.side ? S.press : 0;
    a.paw.setAttribute("transform", `translate(${end.x} ${end.y}) rotate(${rot}) scale(${size * (1 + sq * 0.3)} ${size * (1 - sq * 0.35)})`);
    a.toes.forEach((t, i) => t.setAttribute("transform", `translate(0 ${Math.sin(now / 55 + i * 2.2 + sign) * 1.8 * S.typing * (1 - clamp(reach, 0, 1))})`));
  }

  function draw(now) {
    const o = origin();
    dog.root.setAttribute("transform", `translate(${o.x} ${o.y})`);
    if (!S.busy) {
      S.look = watchingMouse() ? "mouse" : "laptop";
      host.dataset.look = S.look;
    }
    const label = S.message || (S.endsAt ? timeLeft() : "--:--");
    if (dog.timer.textContent !== label) dog.timer.textContent = label;

    const g = eyeGoal(o);
    S.eye.x = lerp(S.eye.x, g.x, 0.22); S.eye.y = lerp(S.eye.y, g.y, 0.22);
    S.lid = lerp(S.lid, S.look === "laptop" ? 0.18 : 0, 0.2);
    if (now > S.nextBlink + 150) S.nextBlink = now + 1800 + Math.random() * 3000;
    const blink = now > S.nextBlink ? 0.1 : 1 - S.lid;

    const sh = S.shake, down = S.look === "laptop" ? 1 : 0;
    const bob = Math.sin(now / 330) * 0.9 + down * 2;
    dog.head.setAttribute("transform", `translate(${sh * 4 + S.eye.x * 0.5} ${bob}) rotate(${sh * 3 + S.eye.x * 0.8} 100 118)`);
    dog.face.setAttribute("transform", `translate(${sh * 11 + S.eye.x * 0.5} ${S.eye.y * 0.5})`);
    dog.top.setAttribute("transform", `translate(${-sh * 3} 0)`);
    dog.earL.setAttribute("transform", `rotate(${-sh * 14 + Math.sin(now / 500)} 62 62)`);
    dog.earR.setAttribute("transform", `rotate(${-sh * 14 - Math.sin(now / 500)} 138 62)`);
    dog.tail.setAttribute("transform", `rotate(${Math.sin(now / (S.wag ? 70 : 260)) * (7 + S.wag * 9) * (1 - S.frown)} 150 182)`);

    dog.eyes.forEach((e) => {
      e.open.setAttribute("transform", `scale(1 ${blink})`);
      e.pupil.setAttribute("transform", `translate(${S.eye.x * 0.8} ${S.eye.y * 0.8})`);
    });
    dog.brows.forEach((b, i) => b.setAttribute("transform", `translate(${i ? 117 : 83} ${61 + S.frown * 4}) rotate(${(i ? -1 : 1) * S.frown * 20})`));
    dog.mouth.setAttribute("d", `M100 99V104M91 ${lerp(105, 110, S.frown)}Q100 ${lerp(111, 103, S.frown)} 109 ${lerp(105, 110, S.frown)}`);

    dog.bark.setAttribute("ry", S.mouthOpen * 8);
    dog.bark.setAttribute("opacity", S.mouthOpen > 0.05 ? 1 : 0);

    drawArm("left", now); drawArm("right", now);
  }

  let raf = 0, last = 0;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (!S.busy && now - last < 30) return; // beim Tippen reichen ~30 Bilder/s
    last = now;
    draw(now);
  }
  function updateVisible() {
    const show = S.learning || S.busy;
    host.style.display = show ? "block" : "none";
    cancelAnimationFrame(raf);
    if (show) raf = requestAnimationFrame(loop);
  }

  function tween(ms, fn, ease = easeInOut) {
    return new Promise((done) => {
      const t0 = performance.now();
      const step = () => {
        const t = clamp((performance.now() - t0) / ms, 0, 1);
        fn(ease(t));
        t < 1 ? requestAnimationFrame(step) : done();
      };
      step();
    });
  }

  // ---------- Ablauf ----------
  const alive = () => !!chrome.runtime?.id;
  const send = (m) => { if (alive()) return chrome.runtime.sendMessage(m).catch(() => null); };
  const phase = (p) => { host.dataset.phase = p; };

  function aim(tabX, zoom = 1) {
    // Opera hat links eine Seitenleiste; sie wird aus der Fensterbreite herausgerechnet.
    const sidebar = Math.max(0, outerWidth - innerWidth * zoom);
    const x = clamp((tabX - sidebar) / zoom, 24, innerWidth - 24), o = origin();
    S.target = { x: x - o.x, y: 20 - o.y };
    S.side = x < o.x + W / 2 ? "left" : "right";
  }

  async function catchTab(m) {
    S.busy = true; updateVisible();
    S.mouse = S.mouse || m.mouse || { x: innerWidth / 2, y: 0 };
    aim(m.tabX, m.zoom);
    phase("maus"); S.look = "mouse"; S.typing = 0;
    await wait(900);
    phase("greifen"); S.look = "tab";
    await tween(700, (t) => { S.reach = t; }, easeOutBack);
    await tween(130, (t) => { S.press = t; });
    send({ type: "close", targetId: m.targetId });
    await tween(160, (t) => { S.press = 1 - t; });
    await wait(150);
    await scold();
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
    if (m?.type === "catch") queue = queue.then(() => catchTab(m));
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
