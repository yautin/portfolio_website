# Audio checks

Render within the isolated studio using ?monitor. The monitor uses exactly the game's score and voice code with a seeded sequence of actions. Full-resolution masters and cue timing JSON live outside Git in the matching Audio-Masters directory. No Mac system volume changes, microphone or system-wide capture.

## Midnight Broadcast

First pass in Chrome at 44.1 kHz. A 92 s master peaked at 0.734. Throttle masked the lower lead. Reduced the sustained engine and wind layers, softened the click, lengthened the lead sustain, added a stereo reverb return for the synths and a filtered tape tail. The revised master peaked at 0.726, with stereo RMS 0.149 and mono 0.147. The isolated 67 s music loop peaked at 0.719 and the FX and environment pass at 0.521. Listened to excerpts including launch, shift, slide, gate entry, tunnel and finish. The longer lead is more audible in the final phrase. Physical device listening remains pending.

## The fifth bell

The Rain District score is a 32-bar cycle in 6/8. Brass partials, sympathetic plucked voices, winds, bowed harmony, filtered rain and drums respond to movement and encounter state. The emitted light carries the opening notes away. Catching it resolves the end of the falling phrase.

Used ?monitor&ll, OfflineAudioContext at 44.1 kHz stereo, the first level pilot and the default faders. In the first pass, impact and landing shared a transient. Gave a landed step a lower wooden resonance and two much softer layers of noise. A faint is an in-stage event, preserving the underlying music across recovery. Auditioned excerpts around 0, 15, 20 and 48 s. Stereo masters and event logs are in Last-Lantern/Audio-Masters.

| Render | Duration | Sample peak | Stereo RMS | Mono RMS |
|---|---:|---:|---:|---:|
| Mix | 61 s | .707 | .134 | .131 |
| Music | 61 s | .593 | .124 | .121 |
| Effects and ambience | 61 s | .569 | .056 | .055 |
| Muted | 8 s | 0 | 0 | 0 |

Audio balance on phones, headphones and external speakers needs a listening session on those devices.

## Theatre and guardian

Theatre and sanctuary switch harmony, key and tempo. The final encounters accelerate the score. Rendered 110 s of Curtain call and 146 s of Morning, unbound with their actual pilot cues. The block initially reused the injury sound. Separated the hollow metallic block, varied breath and attack, softened the noisy component of the sword and gave the pre-attack cue two registers. Auditioned before and after around the two bosses at 92 and 119 s. Final theatre mix peaked at .708 with stereo RMS .140 and mono .138, guardian peak .708, stereo .138 and mono .135. Masters are mix-7 and mix-11 in Last-Lantern/Audio-Masters. Prologue and epilogue have short, separate performances of the theme.
