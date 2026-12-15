# Real-footage ad (the preferred route)

This is the route behind `alnahas-ad-v6`, the version the owner approved («جميل جدا التصميم»).
It cuts real stock footage on the beat of real music. A transparent motion-graphics layer goes on top, with a cloned Arabic male voice and recorded sound effects.
Every source is free for commercial use, and none needs an account or API key.
Scripts are in `real/`.

## Sources (all reachable once the hosts are allowed)
| What | Where | License |
|---|---|---|
| Footage | Metadata from HF `jovianzm/Pexels-400k` (`pexels_400k.parquet`: title, `video` = `https://pexels.com/download/video/<id>/`, thumbnail, duration, view_count) | Pexels license: commercial use OK, no attribution needed |
| Music | HF `mrfakename/cc0-music-captioned`: 9,015 human-made instrumentals with captions, 591 parquets | CC0 |
| SFX | HF `Jacob121294/bank-sfx` (`bank-sfx-v1.zip` + `manifest.json`, 1,946 Freesound/Kenney sounds) and `flreey/sfxmint-cc0-sound-effects` (`sample/*.mp3`) | CC0 |
| Voice reference | HF `tunis-ai/arabic_speech_corpus` (Halabi corpus, male studio voice, consented for speech tech), test parquet | CC-BY-4.0 |

Hosts these sources need: huggingface.co, cas-bridge.xethub.hf.co, cdn-lfs.hf.co, us.aws.cdn.hf.co, pexels.com, www.pexels.com, videos.pexels.com and images.pexels.com.
- Set `HF_HUB_DISABLE_XET=1`.
- Download with **curl -L**. ffmpeg does not go through the proxy.
- Do not use MBZUAI/ArVoice: its DUA is non-commercial.

## Steps
1. **Find footage.**
   - Filter the Pexels parquet titles with regex, for example `construction worker|dump truck|loader|bulldozer|excavator|welding|blueprint`.
   - Make a thumbnail grid and pick the shots by eye.
   - curl the picks into `src/<id>.mp4`, then make 8-frame strips of each clip to choose in-points.
2. **Pick the music first; it sets the cut grid.**
   - Read only the `text` column of each parquet, ranged through `HfFileSystem` (`real/music-captions.py`), and grep for words like epic, driving, percussion.
   - Download candidates with `real/music-get.py` and look at the spectrogram, tempo and RMS with librosa.
   - v6 used `113:13`, cinematic ethnic toms at 117.5 BPM, starting from 0.19 s. Bars are 2.01 s, it gets louder at 16.08 s, and the final hit is at 32.16 s.
3. **Shot list.**
   - `real/shots-example.txt` has one line per shot: `name id ss frames speed cropX`.
   - Each section is 2 bars (about 121 frames). The montage section cuts on every beat (15 frames).
   - Check every 9:16 crop on a preview sheet before building.
   - `real/build-shots.sh` scales with an alternating push-in or pull-out, crops to 1080×1920 at `cropX`, applies the house grade and trims to exact frames. It then concatenates the shots plus a white tail for the end card.
4. **Overlay.**
   - `real/overlay-template.html` is the transparent layer, rendered with `real/render-alpha.js` to qtrle argb `.mov`.
   - **Everything sits inside `#stage` (1080×1920, overflow hidden).** In the old version the wipe layer was wider than the page in RTL. The whole overlay shifted right and words were cut off. That was the «المقطع مقصوص» complaint.
   - **Load the Cairo weights before `fit()` runs.** `fit()` shrinks any line wider than the 940 px safe width.
   - Give each section one text block: a white headline plus a gold word or gold plate, and a small «01 النقل» kicker.
   - Reveal with blur and rise, hold at least 1.5 s fully readable, and exit at the cut. Don't use overflow masks that hide parts of glyphs.
   - Time each text to the word the narrator says: get word times from whisper, and remember they carry the 0.5 s pad.
5. **Voice.** Use SILMA with reference `ref93.wav` from the Halabi test set (`real/halabi-ref.py`). Ref text: «وَمِنْ تِلْكَ السِّلَع، الشَّايُ الصِّينِيُّ، وَالْوَرَقُ وَالْبَارُودُ وَالْبُوصِلَةُ».
   - Its pitch range is about 2.7 semitones, about twice the old ClArTTS voice, so it sounds livelier.
   - **Never put a comma after the first word of a line.** SILMA swallows that word («لودرات، حفارات…» lost «لودرات»).
   - Generate 3 seeds per line. Check with `whisper-words.py medium` (pad 0.5 s; whisper drops a first word that starts at 0) and pick the take with the widest F0 range.
   - Post chain: `atempo=1.06`, HPF 75, +2 dB @170, −2 dB @320, +3.5 dB @3.4k, de-esser, comp 3.5:1, limiter.
6. **Mix** with `real/mix.py`.
   - `hit(name, peak_t, at)` lands each SFX's transient exactly on a cut or text.
   - Machinery beds run under their shots (truck idle, JCB engine).
   - The music is ducked about 5 dB under the voice. Normalize to −14 LUFS.
   - Re-check the full mix with whisper medium, section by section.
7. **Composite.** Use `base.mp4` + `overlay.mov` + audio, with shake via crop expressions on hits, at `-crf 17`. Then check a 15-frame contact sheet.

## Script that worked (v6)
- «كل إنجاز كبير، يبدأ من الأرض!»
- «ومن قلب المملكة، نبني معك!»
- «قلّابات، تنقل!»
- «وشيولات تحمّل!»
- «وفريق عمل، لا يعرف المستحيل!»
- «لودرات وحفّارات جاهزة لمشروعك!»
- «مؤسسة مروان إبراهيم النحاس للمقاولات.»
- «شريكك في الإنجاز!»
