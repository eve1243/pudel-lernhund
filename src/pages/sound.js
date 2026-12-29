// Aufnahme mit drei Bellern; die Stille am Anfang wird übersprungen.
const START = 0.16, LENGTH = 2;

// Signale als kurze Glockentöne: tiefer zur Pause, höher zum Lernen, drei am Ende.
const CHIMES = { break: [784, 523], learn: [523, 784], done: [523, 659, 1047] };

async function bark(ctx) {
  const file = await fetch("/assets/sounds/bellen.ogg");
  const source = ctx.createBufferSource();
  source.buffer = await ctx.decodeAudioData(await file.arrayBuffer());
  source.connect(ctx.destination);
  source.start(0, START, LENGTH);
  return source;
}

function chime(ctx, notes) {
  let last;
  notes.forEach((frequency, i) => {
    const t = ctx.currentTime + 0.05 + i * 0.28;
    // Der leise Oberton macht aus dem Pieps eine Glocke.
    for (const [factor, volume] of [[1, 0.3], [2.76, 0.06]]) {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.value = frequency * factor;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.15);
      last = osc;
    }
  });
  return last;
}

async function play(name) {
  const ctx = new AudioContext();
  await ctx.resume();
  const source = name === "bark" ? await bark(ctx) : chime(ctx, CHIMES[name]);
  const played = await new Promise((done) => {
    source.onended = () => done(true);
    setTimeout(() => done(false), 7000);
  });
  await ctx.close();
  return played;
}

chrome.runtime.onMessage.addListener((m, _s, reply) => {
  if (m.type !== "play") return;
  play(m.name).then(reply, () => reply(false));
  return true;
});
