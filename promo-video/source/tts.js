// Gemini TTS voiceover builder.
// Usage: node tts.js            -> needs GEMINI_API_KEY; writes vo/*.wav, voice.wav, cues.txt (timed to real speech)
//        node tts.js --estimate -> no API; writes cues.txt with estimated timings only
const fs = require('fs');
const LINES = [ // [planned start (s), text]
  [0.15, "Followers don't equal sales."],
  [1.75, "Fit does."],
  [2.9, "Meet CreatorMatch."],
  [4.05, "Creators, matched by fit."],
  [5.7, "Describe your launch in plain words."],
  [8.0, "We read the brief."],
  [9.7, "Get creators ranked by fit,"],
  [11.4, "with the reasons why."],
  [12.8, "Best match first."],
  [14.1, "Every creator is verified,"],
  [15.6, "rated, and reviewed."],
  [17.3, "Run campaigns. Back live shows."],
  [19.15, "Track every result."],
  [20.55, "CreatorMatch."],
  [21.6, "Find creators who actually fit."],
];
const DUR = 24, SR = 44100;
const MODELS = (process.env.GEMINI_TTS_MODEL || 'gemini-2.5-flash-preview-tts,gemini-2.5-pro-preview-tts').split(',');
const VOICE = process.env.GEMINI_TTS_VOICE || 'Puck';
const STYLE = 'Say this as an upbeat, confident, fast-paced product promo voiceover, crisp and energetic:';
const fmt = s => { const ms = Math.round(s * 1000); const h = String(Math.floor(ms / 3600000)).padStart(2, '0'); const m = String(Math.floor(ms / 60000) % 60).padStart(2, '0'); const sec = String(Math.floor(ms / 1000) % 60).padStart(2, '0'); return `${h}:${m}:${sec}.${String(ms % 1000).padStart(3, '0')}`; };

function writeCues(timed) {
  fs.writeFileSync('cues.txt', timed.map(([a, b, t]) => `${fmt(a)} --> ${fmt(b)} ${t}`).join('\n') + '\n');
}
function wav(path, ch, sr, data) { // data: Float32Array interleaved
  const b = Buffer.alloc(44 + data.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + data.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(ch, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * ch * 2, 28); b.writeUInt16LE(ch * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(data.length * 2, 40);
  for (let i = 0; i < data.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, data[i])) * 32767), 44 + i * 2);
  fs.writeFileSync(path, b);
}
async function tts(text) {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  let lastErr;
  for (const model of MODELS) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: [{ text: `${STYLE} ${text}` }] }],
        generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } } } })
    });
    const j = await r.json();
    if (!r.ok) { lastErr = `${model}: ${r.status} ${j.error && j.error.message}`; continue; }
    const part = j.candidates[0].content.parts.find(p => p.inlineData);
    const mime = part.inlineData.mimeType; const rate = +((mime.match(/rate=(\d+)/) || [])[1] || 24000);
    const raw = Buffer.from(part.inlineData.data, 'base64');
    const pcm = new Float32Array(raw.length / 2); for (let i = 0; i < pcm.length; i++) pcm[i] = raw.readInt16LE(i * 2) / 32768;
    return { pcm, rate, model };
  }
  throw new Error(lastErr);
}
function trim(pcm, rate) { // trim leading/trailing silence
  const win = Math.floor(rate * 0.01), th = 0.012; let a = 0, b = pcm.length;
  const rms = (s) => { let e = 0; for (let i = s; i < s + win && i < pcm.length; i++) e += pcm[i] * pcm[i]; return Math.sqrt(e / win); };
  while (a < pcm.length - win && rms(a) < th) a += win;
  while (b > a + win && rms(b - win) < th) b -= win;
  return pcm.slice(Math.max(0, a - Math.floor(rate * 0.02)), Math.min(pcm.length, b + Math.floor(rate * 0.06)));
}
function resample(pcm, from, to) {
  const n = Math.floor(pcm.length * to / from), o = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i * from / to, k = Math.floor(x), f = x - k; o[i] = (pcm[k] || 0) * (1 - f) + (pcm[k + 1] || 0) * f; }
  return o;
}

(async () => {
  if (process.argv.includes('--estimate')) {
    const timed = LINES.map(([s, t], i) => { const words = t.split(/\s+/).length; const next = LINES[i + 1] ? LINES[i + 1][0] - 0.08 : DUR - 0.3; return [s, Math.min(next, s + 0.3 + words * 0.32), t]; });
    writeCues(timed); console.log('wrote estimated cues.txt'); return;
  }
  if (!process.env.GEMINI_API_KEY && !process.env.GOOGLE_API_KEY) { console.error('GEMINI_API_KEY is not set'); process.exit(2); }
  fs.mkdirSync('vo', { recursive: true });
  const clips = [];
  for (let i = 0; i < LINES.length; i++) {
    const [, text] = LINES[i];
    const { pcm, rate, model } = await tts(text);
    const c = resample(trim(pcm, rate), rate, SR);
    wav(`vo/${String(i).padStart(2, '0')}.wav`, 1, SR, c);
    clips.push(c); console.log(`line ${i} (${model}): ${(c.length / SR).toFixed(2)}s  "${text}"`);
  }
  // place clips: keep planned start unless the previous clip is still talking
  const out = new Float32Array(DUR * SR * 2); const timed = []; let cursor = 0;
  clips.forEach((c, i) => {
    let start = Math.max(LINES[i][0], cursor + 0.06); const len = c.length / SR;
    if (start + len > DUR - 0.2) start = Math.max(cursor, DUR - 0.2 - len);
    const s0 = Math.floor(start * SR);
    for (let k = 0; k < c.length && s0 + k < DUR * SR; k++) { out[(s0 + k) * 2] += c[k]; out[(s0 + k) * 2 + 1] += c[k]; }
    timed.push([start, start + len, LINES[i][1]]); cursor = start + len;
    if (start - LINES[i][0] > 0.25) console.log(`  note: line ${i} pushed ${(start - LINES[i][0]).toFixed(2)}s late`);
  });
  let pk = 0; for (const v of out) pk = Math.max(pk, Math.abs(v)); const g = pk > 0 ? 0.9 / pk : 1; for (let i = 0; i < out.length; i++) out[i] *= g;
  wav('voice.wav', 2, SR, out); writeCues(timed); console.log('wrote voice.wav and cues.txt');
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
