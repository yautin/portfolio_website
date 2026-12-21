# Coast Road and the cast · CROWN-011

21 December 2026 · local review · [Play](http://127.0.0.1:4250/fun/crownpaw-grand-prix) · [Compare three arrangements](http://127.0.0.1:4239/kingdom/listen/) · [Hear all seven selections](http://127.0.0.1:4239/kingdom/encore/roll-call.m4a)

## Title and menu

The title cut is twelve shots of the live course, 576 frames at 30 fps. The 19.2-second repeat fits twelve bars of **Coast Road**. The 32-bar, 150 BPM score carries on across course, driver and kart selection. Let the film repeat and a different part of the song will play under it. The separate foyer trailer and the race use the [single recording of Special Delivery](CROWNPAW-AUDIO.md).

Music starts on a user gesture. Music, effects, master mute and the Soft mix work independently. A blocked context or a failed download leaves the controls usable. A missing button bank cannot silence the band or the cast. Leaving the title or hiding the page releases or suspends audio as appropriate.

## Press, then reply

A short switch closes immediately. A small brass return marks a commitment. Moving between choices has a much quieter detent. Activating a driver gives the click 215 ms of room before the driver answers. The backing track dips by 1.7 dB during the reply. The mouth follows the recording’s accents via `lines.ts`. No speech articulations in reduced motion.

| Driver | Call | Driver | Call |
| --- | --- | --- | --- |
| Mochi | Wings up! | Sprout | Hi-yah! |
| Pip | Drop the beat! | Maple | Sweet! |
| Mallow | Lift off! | Bosun | Ahoy! |
| Biscuit | All aboard! | | |

Arrows, focus movement, swipe browsing and entering kart setup do not repeat a driver call. Selecting another driver fades the previous reply. Repeated presses stay tactile without layering the same words. Keyboard, pointer, multitouch and simulated D-pad checks cover consecutive commands, skipping, going back, repeated taps and late audio.

## Listening passes

1. **Piercing top end.** Retired the bright electronic lead. Tested a quieter piano arrangement in the menu. Its repeated piano figure still drew attention away from the choices.
2. **Phrasing and loop.** Matched three mixes at about −22.4 LUFS. Chose the guitar-led take for the local build. Started on the hook and trimmed 2 dB around 3.23 kHz. The edited seam has a 76 ms overlap, plus 120 ms of audio outside either end for codec padding. Checked the repeat and film cuts from the running page. No synthetic standby melody.
3. **Weight and timing.** Replaced pitched clicks with switch, return spring and bell textures. Compared the isolated effects and a rapid seven-driver pass. The combined browser recording measured −18.9 LUFS / −4.9 dBTP in Chrome at 48 kHz and −19.0 / −5.0 in WebKit at 44.1 kHz. Full gain measured −15.2 / −1.8, Soft measured −23.8 / −9.8. Muted recordings were silent. These are local digital measurements, not a headphone comfort guarantee.

## Sources and verification

The [music reference](https://www.youtube.com/watch?v=YWkbfwTN46Y) informed the interplay between the lead and rhythm parts. The [selection reference](https://www.youtube.com/watch?v=fcYiCcycSDM&t=12s) informed the space between button and reply. No audio from either clip was sampled.

- `coast-road.mp3` is a new edit of an existing original Eleven Music v2 take, `tides/band/d1.take`. The master is built by `overture/tour/master.py`. The film is built with `arcade/tools/crown/title-film.mjs`. Both AV1 and AVC renditions are available.
- `button-box.mp3` has ten cells of 250 ms. Two original ElevenLabs text-to-sound v2 sessions supply mechanical and brass layers. The remaining layers are original local renders. `roll-call.mp3` has seven one-second cells using seven library voices and original lines rendered with Eleven v4. The pair weighs 96,930 bytes.
- Private session records, selected takes, checksums and usage are in `overture/foley/provenance.json`. Rebuild from the original checkout with the studio Python environment and `PUB` pointing to the Crownpaw public folder. Run `overture/foley/master.py voice buttons` to audition. Add `install` only when replacing the game banks. No external generation is required for a rebuild. Check the account plan and selected voice rights before public release.
- Listen to the private `overture/mix/box*.m4a` files alongside the corresponding JSON measurements. `overture/foley/controls/` holds the input traces and `foley/review/mouths.jpg` the articulation sheet. See `crown-menu.test.ts`, `crown-music.test.ts`, `tests/e2e/crown-feedback.spec.js` and [full checks](CROWNPAW-REVIEW.md).
