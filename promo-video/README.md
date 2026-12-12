# CREATORMATCH promo video

| File | What it is |
|---|---|
| `creatormatch_promo_24s_music.mp4` | Current cut: 24 s, 1920x1080, 30 fps, "Followers ≠ sales" hook, 15 short subtitle lines, music. No voiceover yet. |
| `creatormatch_promo.mp4` | First cut: 30 s, longer subtitles, music. |

## How it is made (`source/`)

1. `video.html` — every scene is HTML/CSS animated by a `seek(t)` function (brand fonts Darker Grotesque + Hanken Grotesk, avatars from `assets/`).
2. `node cap.js frames` — renders 720 JPEG frames with headless Chrome (`npm i puppeteer-core`).
3. `node music.js` — synthesizes the 150 BPM soundtrack (`music.wav`).
4. Frames → video, subtitles (`cues.txt`, Russo One, word-by-word green highlight), music and -14 LUFS loudness are done with the ffmpeg skill scripts (`sequence.py`, `caption.py`, `audio.py`, `loudness.py`).
5. `node tts.js` — Gemini TTS voiceover (needs `GEMINI_API_KEY`); writes `voice.wav` and re-times `cues.txt` to the real speech. `node tts.js --estimate` writes estimated timings only.
