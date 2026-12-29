// Zeichnet den Pudel als SVG und hängt ihn in die Seite.
// Die Dateien in diesem Ordner teilen sich nur das Objekt "Poodle". Sie werden
// in der Reihenfolge drawing, animation, behavior geladen.
(() => {
  const HOST_ID = "pudel-lernhund";
  const C = { line: "#3b2114", dark: "#6a3d24", fur: "#8f5835", light: "#a96d45", muzzle: "#c08a5e" };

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

    // Schlafzeichen für die Pause
    d.zs = [[142, 34, 15], [156, 18, 20], [174, -2, 26]].map(([x, y, size]) => {
      const z = el(root, "text", {
        x, y, fill: C.light, stroke: C.line, "stroke-width": 3, "paint-order": "stroke",
        "font-family": "system-ui, sans-serif", "font-weight": 800, "font-size": size, opacity: 0,
      });
      z.textContent = "z";
      return z;
    });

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

  function mount() {
    document.getElementById(HOST_ID)?.remove();
    const host = document.createElement("div");
    host.id = HOST_ID;
    host.style.cssText = "all:initial;position:fixed;inset:0;pointer-events:none;z-index:2147483647;display:none";
    const svg = el(host.attachShadow({ mode: "closed" }), "svg", { width: "100%", height: "100%" });
    svg.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none";
    const dog = buildDog(svg);
    dog.root.style.cssText = "pointer-events:all;cursor:grab;touch-action:none";
    document.documentElement.appendChild(host);
    return { host, dog };
  }

  globalThis.Poodle = { mount };
})();
