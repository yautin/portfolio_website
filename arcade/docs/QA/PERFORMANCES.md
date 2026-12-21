# Driver performances · CROWN-012

21 December 2026 · [Watch the seven drivers](http://127.0.0.1:4239/kingdom/encore/) · [Selection sounds](OPENING.md) · [Finish reactions](VICTORY.md)

The [movement reference](https://www.youtube.com/watch?v=Sl3LJKSqjww) showed how well a small repeated weight shift reads against a quiet background. Each driver now has a signature action with one clear silhouette. Selecting a driver gives a short reaction. Staying on that driver lets their solo continue. Dragging turns the view. The eyes follow within a forward cone and ease back towards neutral when the head turns too far. Seated drivers keep their hands on the wheel and have quiet breathing, gaze and blinks. **No dancing during vehicle selection.**

| Driver | On foot | At the flag for a podium |
| --- | --- | --- |
| Mochi | Pilot’s wave and banking turns | Tips the goggles and spreads both paws |
| Pip | Record scratch and backbeat nod | Cups one ear and trades paws on the decks |
| Mallow | Moon hop with a long float | Springs above the seat and circles the helmet |
| Biscuit | Bow and two-step march | Rings the tram bell, touches the cap and bows |
| Sprout | Low guard and paired blocks | Throws a one-two, then holds guard |
| Maple | Baker’s clap and sidestep | Claps, blows kisses and hugs the lens |
| Bosun | Sailor’s greeting and oar pulls | Hauls the anchor and salutes |

## Fit and choreography

1. **Arms first.** Long reaches on the bars made the smaller drivers look stretched. Moved the grips in, reshaped sleeves and added shoulder and elbow controls to the art masters. Over 8,736 measured sample poses, average reach fell from 0.488 to 0.403 scene units and peak reach fell from 0.699 to 0.485. The full steering sweep separately sampled 53,088 poses. Checked racing, free gestures and 49 mixed cockpits before the performance pass.
2. **Feet and transitions.** Earlier movement came from rotating the whole body. Added eight standing leg controls to the 28-joint rig at runtime. Shoes can hold their mark under a moving hip. Corrected simultaneous foot lift during Biscuit’s march. Limited cubic tangents keep each keyframe reversal clean. A 178 ms blend replaced a jump of up to 57 pixels when interrupting a flourish. Tested 96 different entry offsets and inspected the front, side, rear and silhouette sheets. The leg check sampled 7,105 poses and 2,188,340 vertices.
3. **Faces and the seat.** Separating the lens from torso turns stopped the eyes looking away at the crest of a gesture. Added asymmetric expressions and accent-timed mouths. Checked all seven calls over 49 close-ups. Verified steering grips at three angles across all 49 pairs, 70,707 samples, and inspected the shoulders in the glider view. A conservative vest proxy just touches Bosun at extreme reach (about 0.0064 scene units of overlap). No visible opening in the inspected views. Reduced motion holds the selected pose and suppresses the repeating choreography.

The important files are `showroom-dances.ts`, `showroom-fit.ts`, `showroom-gaze.ts`, `showroom-seat.ts`, `expression.ts`, `lines.ts` and `salute.ts`. The local art masters remain under `signatures/tools/`. Production meshes and expression graphics are packaged with the racer. Run the Crownpaw dances, gaze, knees, riders, seat and salute tests through `npm run arcade:test`.

Private evidence lives under `overture/dance/`, `gaze/`, `seat/` and `foley/review/mouths.jpg` beside the verified originals. [Full review](CROWNPAW-REVIEW.md).
