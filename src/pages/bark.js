// Aufnahme mit drei Bellern; die Stille am Anfang wird übersprungen.
const START = 0.16, LENGTH = 2;

async function play() {
  const ctx = new AudioContext();
  const file = await fetch("/assets/sounds/bellen.ogg");
  const source = ctx.createBufferSource();
  source.buffer = await ctx.decodeAudioData(await file.arrayBuffer());
  source.connect(ctx.destination);
  await ctx.resume();
  const played = await new Promise((done) => {
    source.onended = () => done(true);
    setTimeout(() => done(false), 7000);
    source.start(0, START, LENGTH);
  });
  await ctx.close();
  return played;
}

chrome.runtime.onMessage.addListener((m, _s, reply) => {
  if (m.type !== "play-bark") return;
  play().then(reply, () => reply(false));
  return true;
});
