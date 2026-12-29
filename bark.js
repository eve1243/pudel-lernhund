// Das Bellen wird berechnet: ein kurzer fallender Ton plus etwas Rauschen.
function woof(ctx, out, t) {
  const osc = ctx.createOscillator(), tone = ctx.createGain(), low = ctx.createBiquadFilter();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(420, t);
  osc.frequency.linearRampToValueAtTime(680, t + 0.04);
  osc.frequency.exponentialRampToValueAtTime(230, t + 0.17);
  low.type = "bandpass"; low.frequency.value = 1100; low.Q.value = 0.8;
  tone.gain.setValueAtTime(0.001, t);
  tone.gain.exponentialRampToValueAtTime(0.9, t + 0.02);
  tone.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
  osc.connect(low).connect(tone).connect(out);
  osc.start(t); osc.stop(t + 0.2);

  const buf = ctx.createBuffer(1, ctx.sampleRate * 0.12, ctx.sampleRate), data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
  const noise = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain();
  noise.buffer = buf; band.type = "bandpass"; band.frequency.value = 1500; gain.gain.value = 0.5;
  noise.connect(band).connect(gain).connect(out);
  noise.start(t);
}

async function play() {
  const ctx = new AudioContext();
  await ctx.resume();
  const out = ctx.createDynamicsCompressor();
  out.connect(ctx.destination);
  for (let i = 0; i < 3; i++) woof(ctx, out, ctx.currentTime + 0.02 + i * 0.45);
  // Die Soundkarte braucht manchmal einen Moment, bis sie wach ist.
  const limit = Date.now() + 5000;
  while (ctx.currentTime < 1.2 && Date.now() < limit) await new Promise((r) => setTimeout(r, 50));
  const played = ctx.currentTime >= 1.2;
  await ctx.close();
  return played;
}

chrome.runtime.onMessage.addListener((m, _s, reply) => {
  if (m.type !== "play-bark") return;
  play().then(reply, () => reply(false));
  return true;
});
