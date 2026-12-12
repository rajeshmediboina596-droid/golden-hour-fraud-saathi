// "How to use Saathi" video, step 3: encodes the captured frames with the voice-over into proper MP4s,
// using Microsoft Edge's WebCodecs (H.264 + AAC) and mp4-muxer. Frame-accurate, constant 30 fps,
// the voice mixed sample-accurately at each caption's start time. No ffmpeg needed.
//
//   powershell -File scripts/media/howto-voice.ps1     # 1. narration WAVs   (docs/video/narration)
//   node scripts/media/record-howto.mjs                # 2. frames + captions (docs/video/.frames, .srt, .vtt, cues.json)
//   node scripts/howto-mux.mjs                   # 3. this
//
// Output: docs/video/saathi-how-to-use.mp4 (1920×1080, for YouTube) and public/saathi-how-to-use.mp4 (1280×720, for the site).
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.resolve('docs/video');
const FRAMES = path.join(DIR, '.frames');
const { cues, duration } = JSON.parse(fs.readFileSync(path.join(DIR, 'cues.json'), 'utf8'));
const frames = JSON.parse(fs.readFileSync(path.join(FRAMES, 'frames.json'), 'utf8'));
const muxerJs = fs.readFileSync(path.resolve('node_modules/mp4-muxer/build/mp4-muxer.js'), 'utf8');

const browser = await chromium.launch({ channel: 'msedge' });
const page = await (await browser.newContext({ acceptDownloads: true })).newPage();
page.on('console', (m) => console.log('page:', m.text()));

// localhost is a secure context (WebCodecs needs one); everything is served from disk
await page.route('http://localhost:9/**', (route) => {
  const p = new URL(route.request().url()).pathname;
  if (p === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>render</title><body></body>' });
  if (p === '/mp4-muxer.js') return route.fulfill({ contentType: 'text/javascript', body: muxerJs });
  let m = p.match(/^\/f\/([\w.-]+\.jpg)$/);
  if (m) return route.fulfill({ contentType: 'image/jpeg', body: fs.readFileSync(path.join(FRAMES, m[1])) });
  m = p.match(/^\/n\/(\d\d)\.wav$/);
  if (m) return route.fulfill({ contentType: 'audio/wav', body: fs.readFileSync(path.join(DIR, 'narration', `${m[1]}.wav`)) });
  return route.fulfill({ status: 404, body: '' });
});
await page.goto('http://localhost:9/');
await page.addScriptTag({ url: '/mp4-muxer.js' });

const started = Date.now();
const info = await page.evaluate(
  async ({ cues, frames, duration }) => {
    const FPS = 30;
    const RATE = 48000;
    const N = Math.round(duration * FPS);
    const { Muxer, ArrayBufferTarget } = window.Mp4Muxer;
    const outputs = [
      { name: 'youtube', w: 1920, h: 1080, codec: 'avc1.640028', bitrate: 8_000_000 },
      { name: 'site', w: 1280, h: 720, codec: 'avc1.4d401f', bitrate: 1_100_000 },
    ].map((o) => {
      const target = new ArrayBufferTarget();
      const muxer = new Muxer({
        target,
        video: { codec: 'avc', width: o.w, height: o.h, frameRate: FPS },
        audio: { codec: 'aac', numberOfChannels: 2, sampleRate: RATE },
        fastStart: 'in-memory',
        firstTimestampBehavior: 'offset',
      });
      const enc = new VideoEncoder({ output: (c, meta) => muxer.addVideoChunk(c, meta), error: (e) => console.error(e.message) });
      enc.configure({ codec: o.codec, width: o.w, height: o.h, bitrate: o.bitrate, framerate: FPS, avc: { format: 'avc' } });
      const canvas = new OffscreenCanvas(o.w, o.h);
      return { ...o, target, muxer, enc, canvas, ctx: canvas.getContext('2d') };
    });

    // ---- voice-over: every line at its caption's start, mixed offline (sample-accurate)
    // clarity chain: cut rumble below 80 Hz and a gentle presence lift at 3 kHz, then peak normalisation below.
    // No compressor or limiter: in a speech-recognition test they made the words harder to make out
    // (93% of words recognised with EQ only, 88% with a limiter, 85% with compression).
    const off = new OfflineAudioContext(2, Math.ceil((duration + 0.5) * RATE), RATE);
    const highpass = off.createBiquadFilter();
    highpass.type = 'highpass';
    highpass.frequency.value = 80;
    const presence = off.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.value = 3000;
    presence.Q.value = 0.9;
    presence.gain.value = 2.5;
    highpass.connect(presence).connect(off.destination);
    const pad = (n) => String(n).padStart(2, '0');
    for (const c of cues) {
      const buf = await off.decodeAudioData(await (await fetch(`/n/${pad(c.line)}.wav`)).arrayBuffer());
      const src = off.createBufferSource();
      src.buffer = buf;
      src.connect(highpass);
      src.start(Math.max(0, c.start));
    }
    const mix = await off.startRendering();
    // normalise: loudest peak to -1 dBFS, so the voice is loud and even on phones and laptops
    let peak = 0;
    for (let ch = 0; ch < 2; ch++) for (const x of mix.getChannelData(ch)) peak = Math.max(peak, Math.abs(x));
    const scale = peak > 0 ? Math.min(4, 0.891 / peak) : 1;
    for (let ch = 0; ch < 2; ch++) {
      const d = mix.getChannelData(ch);
      for (let i = 0; i < d.length; i++) d[i] *= scale;
    }
    console.log(`voice peak ${(20 * Math.log10(peak || 1)).toFixed(1)} dBFS, gain ×${scale.toFixed(2)}`);
    const audioOut = (chunk, meta) => outputs.forEach((o) => o.muxer.addAudioChunk(chunk, meta));
    const aenc = new AudioEncoder({ output: audioOut, error: (e) => console.error(e.message) });
    aenc.configure({ codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 2, bitrate: 160_000 });
    const L = mix.getChannelData(0);
    const R = mix.getChannelData(1);
    const total = Math.round(duration * RATE);
    for (let i = 0; i < total; i += 1024) {
      const n = Math.min(1024, total - i);
      const data = new Float32Array(n * 2);
      data.set(L.subarray(i, i + n), 0);
      data.set(R.subarray(i, i + n), n);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((i / RATE) * 1e6), data });
      aenc.encode(ad);
      ad.close();
    }
    await aenc.flush();

    // ---- video: the captured frame showing at each 1/30 s
    let k = 0;
    let shown = -1;
    let bitmap = null;
    for (let i = 0; i < N; i++) {
      const t = i / FPS;
      while (k + 1 < frames.length && frames[k + 1][0] <= t) k++;
      if (k !== shown) {
        bitmap?.close();
        bitmap = await createImageBitmap(await (await fetch(`/f/${frames[k][1]}`)).blob());
        shown = k;
      }
      for (const o of outputs) {
        o.ctx.drawImage(bitmap, 0, 0, o.w, o.h);
        const vf = new VideoFrame(o.canvas, { timestamp: Math.round(t * 1e6), duration: Math.round(1e6 / FPS) });
        o.enc.encode(vf, { keyFrame: i % (FPS * 2) === 0 });
        vf.close();
        while (o.enc.encodeQueueSize > 6) await new Promise((r) => setTimeout(r, 2));
      }
      if (i % 600 === 0) console.log(`frame ${i}/${N}`);
    }
    for (const o of outputs) {
      await o.enc.flush();
      o.muxer.finalize();
    }
    window.__files = outputs.map((o) => [o.name, new Blob([o.target.buffer], { type: 'video/mp4' })]);
    return { frames: N, seconds: N / FPS, sizes: window.__files.map(([n, b]) => `${n} ${(b.size / 1048576).toFixed(1)} MB`) };
  },
  { cues, frames, duration },
);

const saved = [];
page.on('download', (d) => saved.push(d));
await page.evaluate(() =>
  window.__files.forEach(([name, blob], i) =>
    setTimeout(() => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${name}.mp4`;
      document.body.append(a);
      a.click();
    }, i * 400),
  ),
);
while (saved.length < 2) await page.waitForTimeout(200);
for (const d of saved) {
  const dest = d.suggestedFilename() === 'youtube.mp4' ? path.join(DIR, 'saathi-how-to-use.mp4') : path.resolve('public/saathi-how-to-use.mp4');
  await d.saveAs(dest);
}
await browser.close();
console.log(`encoded ${info.frames} frames (${info.seconds.toFixed(1)} s) in ${((Date.now() - started) / 1000).toFixed(0)} s: ${info.sizes.join(', ')}`);
console.log('wrote docs/video/saathi-how-to-use.mp4 (YouTube, 1080p) and public/saathi-how-to-use.mp4 (site, 720p)');
