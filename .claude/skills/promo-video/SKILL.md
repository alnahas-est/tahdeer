---
name: promo-video
description: Make a vertical promo or ad video for the company (ALNAHAS / مؤسسة مروان إبراهيم النحاس للمقاولات) from real stock footage (preferred) or entirely from code — real Pexels shots cut to CC0 music or 3D equipment scenes, kinetic Arabic typography, Arabic male narration, music and sound effects. Use when asked for a video, reel, ad, إعلان, مقطع, or motion graphics for the company.
---

# Promo video

**Preferred route: real footage. Read `REAL-FOOTAGE.md` first.** It covers free stock footage, CC0 human-made music and recorded SFX, a livelier cloned voice and a transparent text layer. The owner approved this look (alnahas-ad-v6). The code-only 3D pipeline below is the fallback.

## Code-only pipeline (fallback)

Everything is generated from code: no stock footage, no paid services.
Output: 1080×1920, 30 fps, H.264 + AAC, about 30 s, loudness −14 LUFS.

## Pipeline
1. **Scenes.** Write one HTML page that exposes `window.render(t)` and sets `window.ready=true`.
   - three.js runs from npm through an import map, with `RoundedBoxGeometry` from `three/addons`.
   - DOM layers sit on top of the canvas for text, wipes, grain and vignette.
   - Every visual must be a pure function of `t`, so frames are deterministic.
2. **Frames.** Serve the folder over a local HTTP server, because modules don't load from `file://`.
   - Launch Playwright Chromium with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`.
   - For each frame call `render(i/30)`, screenshot it, and pipe the JPEG into ffmpeg (`-crf 17`).
3. **Narration.** Use SILMA TTS (`pip install silma-tts`, Apache-2.0, commercial OK).
   - Install it in a Python 3.11 venv (`uv venv -p python3.11`), because it needs numpy ≤ 1.26.
   - For a male voice, clone from a 6–8 s clip of the public-domain ClArTTS dataset (`MBZUAI/ClArTTS`, the test parquet).
   - Write the lines fully diacritised (تشكيل). Use speed 0.9 and generate 2–3 seeds per line.
   - Verify every take with faster-whisper (set `HF_HUB_DISABLE_XET=1`), then keep the take that transcribes correctly.
   - Voice chain: `afftdn, highpass 75, +2 dB @180, +4 dB @3.2k, high-shelf +2 dB @9k, compressor 4:1, limiter`.
4. **Sound effects.** Use SFXMint CC0 samples from the Hugging Face dataset `flreey/sfxmint-cc0-sound-effects` (`sample/*.mp3`).
   - Useful samples: whooshes, `cinematic-boom-01`, `war-drum-01`, `reveal-impact-01`, `logo-reveal-01`, `transition-riser-01`, `mechanical-engine-39`, `mechanical-lever-36` (hydraulics), `sand-pour-01`, `car-on-gravel-01`.
   - sfxmint.com itself allows only 3 downloads a day.
5. **Music.** Synthesise it in numpy at 120 BPM in D minor, with the progression Dm–Bb–F–C.
   - Parts: kick, clap, hats sampled from the library, saw bass, supersaw pad, 16th-note pluck arpeggio.
   - Duck the music and effects 5–6 dB under the voice. Normalise with `loudnorm=I=-14:TP=-1.2`.

## Brand
- Colours: gold `#F2B530`, green `#5C8F6B`, navy `#3D4B80` / deep navy `#26305e`, ink `#1b1f2e`.
- Font: Cairo 900 for headlines, IBM Plex Sans Arabic 600 for small labels.
- End card: white background, `logo.png` (the ALNAHAS wordmark), the full company name, and a navy pill reading «شريكك في الإنجاز».
- Make no claims (prices, 24/7, fleet size) unless the user supplies them.

## Rules that keep it from looking AI-made or amateur
- **Cut on the beat.** At 120 BPM, scene changes land on bar lines (every 2 s), and text slams land on beats.
  Never let everything fade in with the same ease.
- **Mix the easing.**
  - Expo-out for reveals.
  - Back-out (overshoot) for slams.
  - Expo-in-out for wipes.
  - Cubic only for camera moves.
- **Reveal text with masks.** Slide each word up inside an `overflow:hidden` span.
  - Give the mask bottom padding (`.32em`) so Arabic descenders (ل ن ي) and kasra aren't clipped.
  - Don't put tashkeel on on-screen headline words.
- **Use brand transitions, not generic ones.** Use a skewed gold, green and navy bar wipe, or a hard cut with a camera-shake hit.
  - No cross-dissolves, no lens flares, no neon glow, no gradient text.
- **Give the 3D real weight.**
  - Use solid PBR materials, a warm low sun with soft shadows, a sky gradient and fog.
  - Add dust from the rear wheels, sand particles when dumping, and a body bob that scales with speed.
- **Direction of travel.** The vehicle front faces +x, so the ground textures must scroll toward −x (`texture.offset.x = +distance/repeat`).
  Otherwise the machine looks like it is reversing. Check this with two frames 0.05 s apart.
- **Frame for vertical video.** A 30° vertical FOV on a 9:16 frame is narrow horizontally.
  - Side shots of an 8 m truck need a camera distance of about 28 m.
  - Use 2–3 camera angles per machine (side tracking, low front telephoto, 3/4 orbit) rather than one slow orbit.
- **Texture.** Add film grain (about 7 % overlay) and a soft vignette, but turn the vignette down on flat colour cards.
- **Sound design.** Every visual event gets a sound, and every sound has a visual event:
  - riser into a drop
  - boom on the cut
  - hydraulics when the bed or bucket moves
  - sand pour when dumping
  - glitch or whoosh on wipes
  No continuous synthetic beeps.
- **Check before delivering.**
  - Look at a contact sheet of about 12 frames.
  - Run the final mix through whisper to confirm every narration line is intelligible over the music.

## Reference scripts (in `scripts/`)
- `scene-template.html`: the full 30 s ad, with these sections:
  - kinetic intro
  - dotted globe zooming into KSA, with a Riyadh pin
  - dump truck: drive, stop, tip, sand
  - loader: drive, stop, lift
  - colour-card montage
  - logo end card
- `render.js`: `DUR=30 node render.js <sceneDir> video out.mp4`, or `node render.js <sceneDir> shots <outDir> 1 5.5 9` for stills.
- `globe-dots.mjs`: precomputes the land and Saudi dot arrays (needs `d3-geo`, `topojson-client`, `world-atlas`).
- `narrate.py`: the SILMA batch-generation example. `mix.py`: the music, effects and voice mix (`python3 mix.py <wavDir> out.wav`).
