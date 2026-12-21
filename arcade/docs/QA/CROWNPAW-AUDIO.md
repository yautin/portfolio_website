# Special Delivery · CROWN-017

21 December 2026 · Hong Kong · Local review

[Listen to the band](http://127.0.0.1:4239/kingdom/#sound) · [Hear the opening drive, effects and loop return](http://127.0.0.1:4239/kingdom/#audio) · [Play Crownpaw Kingdom](http://127.0.0.1:4250/fun/crownpaw-grand-prix)

## What plays

The first-place percussion in the CROWN-008 arrangement sounded harsh. The race and trailer now use the original band recording alone. Its own drums remain. There is no programmed hat, percussion track, extra horn layer, lap-three pitch or tempo change, or synthesized substitute score. Rank and lap no longer control the music. Replays use the same rule.

The first three bars of the edit start at GO. Guitar and brass carry the forty-bar loop at 156 BPM. The band’s own drum fill brings back the riff. At the finish, the loop fades out before a recorded brass or guitar answer plays. Countdown, crystal break, item, drift, vehicle and flight effects remain separate. [Coast Road and the cast](OPENING.md) cover title and menu audio. The Classic circuits keep their own score.

| File under `public/arcade/long-dog-grand-prix/crown/` | Region | Bytes |
| --- | --- | ---: |
| `special-delivery-intro.mp3` | Three bars, 4.615 s | 74,925 |
| `special-delivery-loop.mp3` | 61.538 s loop, two separate endings outside the loop bounds | 1,676,205 |

The pickup can load during race preparation. The full performance waits for GO. The audio context owns the recordings across restarts. Disabled music, effects-only and muted starts skip both requests. If files fail, gameplay and cues continue. A late intro cannot interrupt a playing loop. A restart permits a fresh request after a failed decode or transfer.

## Listening and timing

Listened to the isolated recording, effects alone and the full drive through a complete loop. The start whistles, engines, crystal crack and wheel sounds remain distinct. The guitar returns after the fill without a second beat or an audible click. Checked the join quietly in mono as well. In the muted drive the lamps, numerals, GO, crystal, course signs, position and steering hint were visible independently of sound. The driver could charge and release a drift with the speakers muted.

From the playground’s stereo 44.1 kHz render, GO occurs at 2.183 s. The main loop enters at approximately 6.850 s and returns at 68.389 s including the master compressor delays. `unplugged/qa/waveform.svg` shows the band, effects, combined mix, mute and both joins. The standalone listening clips have a 3 dB review trim. Game levels below are from the untrimmed browser output and the encoded trailer.

| Render | Seconds | Integrated LUFS | Peak dBTP |
| --- | ---: | ---: | ---: |
| Music | 78 | −18.6 | −7.3 |
| Effects and ambience | 76 | −23.0 | −5.1 |
| Drive | 77 | −17.4 | −4.3 |
| Local trailer | 20 | −18.1 | −4.5 |

The 15-second muted render contained only zeros. Compared two 75-second renders per browser and sample rate, one steady and one with repeated lead changes and a final-lap flag. The stereo samples were byte-identical within each pair in Chrome and WebKit at 44.1 and 48 kHz. A volume reduction, restore, mute, second restore and a muted restart passed separately. The trailer keeps the identical encoded video stream, frame timing and caption timing.

## Browser verification

- A real-time Chrome drive used a virtual standard gamepad on the built site. Bosun on Bramble reached first five times, started lap three in second and won in **2:34.380**. The race started the pickup, one looping source and one recorded finish. There were no rate changes or lead-dependent gain changes. The race context closed on return. The menu has a separate 51.2-second loop.
- In Chrome and WebKit, started muted, restarted, then enabled sound while both music requests returned local HTTP 503s. The race continued with no replacement song. Restoring the files and restarting produced exactly one pickup and one loop. No page errors.
- `arcade/tests/crown-band.test.ts` also checks the replay signal, 30/60/120 Hz scheduling, cache reuse, absent and late buffers, cancellation and both endings. The local studio holds `unplugged/tools/{mix,parity,live,resume}.cjs`, the reports under `unplugged/qa/` and meter output under `unplugged/logs/`. Mobile screens and controllers were emulated. Speaker comfort on physical devices remains a listening check.

## Sources

The original text-directed Eleven Music v2 sessions produced 79 s and 80 s takes for 592.5 and 600 credits respectively. No reference recording was sampled or uploaded. This revision used the existing masters and spent no new credits. In the sibling Long-Dog-Grand-Prix studio, `tides/band/masters.json` holds provenance and hashes. `unplugged/tools/recording.py` verifies the takes before trimming. The pickup and loop are consecutive sections of take two, starting at 0.340 s plus four bars. The gold ending continues that take. The shorter placing answer uses take one. The previous percussion assets are outside the served tree.

Keep the build local. Check the [ElevenLabs Music Terms](https://elevenlabs.io/music-terms) against the generating account and intended use before distribution.
