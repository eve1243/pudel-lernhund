// Bewegt den Pudel: Der Zustand S wird in jedem Bild auf die Zeichnung übertragen.
(() => {
  const W = 200, H = 214;
  const SHOULDER = { left: { x: 60, y: 136 }, right: { x: 140, y: 136 } };
  const REST = { left: { x: 80, y: 157 }, right: { x: 120, y: 157 } };


  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  const easeOutBack = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

  function formatTime(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  }

  function animate(host, dog) {
    const S = {
      learning: false, resting: false, busy: false,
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
        S.look = S.resting ? "nap" : watchingMouse() ? "mouse" : "laptop";
        S.typing = S.resting ? 0 : 1;
        host.dataset.look = S.look;
      }
      const label = S.message || (S.endsAt ? formatTime(S.endsAt - Date.now()) : "--:--");
      if (dog.timer.textContent !== label) dog.timer.textContent = label;

      const g = eyeGoal(o);
      S.eye.x = lerp(S.eye.x, g.x, 0.22); S.eye.y = lerp(S.eye.y, g.y, 0.22);
      S.lid = lerp(S.lid, S.look === "laptop" ? 0.18 : 0, 0.2);
      if (now > S.nextBlink + 150) S.nextBlink = now + 1800 + Math.random() * 3000;
      const nap = S.look === "nap";
      const blink = nap || now > S.nextBlink ? 0.1 : 1 - S.lid;

      const sh = S.shake, down = nap ? 2.5 : S.look === "laptop" ? 1 : 0;
      const bob = Math.sin(now / (nap ? 900 : 330)) * (nap ? 1.8 : 0.9) + down * 2;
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

      dog.zs.forEach((z, i) => {
        z.setAttribute("opacity", nap ? clamp(Math.sin(now / 700 - i * 0.9) + 0.4, 0, 1) : 0);
      });
      dog.timer.setAttribute("fill", S.resting ? "#ffc56b" : "#8df0a8");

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

    return { S, origin, updateVisible, tween };
  }

  Object.assign(globalThis.Poodle, { W, H, clamp, wait, easeOutBack, formatTime, animate });
})();
