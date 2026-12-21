# Arcade foyer

## PLT-008 · 21 December 2026

[For Fun](http://127.0.0.1:4250/fun) · [Desktop](http://127.0.0.1:4239/kingdom/encore/crownpaw-foyer.jpg) · [Phone](http://127.0.0.1:4239/kingdom/encore/crownpaw-phone.jpg) · [Poke response](http://127.0.0.1:4239/kingdom/encore/baby-kinesin.jpg)

Crownpaw Grand Prix has the only Play and Trailer controls. The Last Lantern and Cell Sentinels retain their posters, **In progress** labels and direct development routes. The Lantern film and captions are archived outside the served tree. No request for either file was observed. The [race trailer](CROWNPAW-AUDIO.md) uses the new mix.

With motion enabled, one baby kinesin starts near the middle of the footer track. Poke it for a short reply. The left portal adds another once there is room. The walker shares the desktop footer with input hints and the support link and takes a full row on narrower screens. Account history no longer hosts a second copy. The reduced-motion setting hides the strip.

- Checked Chrome and WebKit at 320 × 568, 390 × 844, 568 × 320, 768 × 1024, 844 × 390, 1024 × 768, 1440 × 900 and 1920 × 1080. The speech bubble fit the lane and the lane stayed clear of the links and tickets. Both emulated touch profiles also accepted taps on a moving walker and the portal at 375 × 812 and retained both walkers on rotation to 812 × 375.
- Poking the walker just before it reached the right portal originally clipped its reply after reentry. The reply now faces right when the walker returns. Rechecked the same text across the crossing in both engines at 320 and 1440 pixels. Six desktop and mobile regression cases passed after the change.
- Checked Enter on the walker, portal cooldown, reduced motion, single-trailer focus, controller movement, dialog return, Account, Rewards and both development routes. The account tests use local fixtures. See `unplugged/logs/` and `unplugged/captures/` in the sibling studio.
- The [arcade review](CROWNPAW-REVIEW.md) records build, accessibility and navigation checks. The December 18 notes below cover the older layout.

## Original double bill

## Local development preview

Chrome on Apple silicon, 18 December UTC. Visit /fun with no session. See the sibling Captures directory for hub-a, hub-b, hub-c, trailer-c and visit-am/lantern-c.

- First pass at 320, 375, 390, 430, 768, 1024, 1440 and 1920 CSS pixels. The two teaser posters, typefaces and programme loaded without pulling a video, Phaser, Three.js or wallet code. Hero and gameplay use separate assets.
- At 667 × 375, the second film was over two full screens below the first. Switched short landscape layouts to two columns. Verified 568 × 320, 667 × 375 and 844 × 390. Tightened 1080 × 605 and 1280 × 720 so all primary actions fit. Lifted the light and rear lamps clear of the titles on landscape phones and raised 320px genre text to 11px.
- A keyboard test found focus returning to the body after Escape. Native dialogs now close during layout cleanup, before removal. Closing Settings, both previews, Credits and Account restores focus on the triggering control. Returning from Chapters focuses the previous poster on a 390px screen.
- Native video controls, default muted, English sound captions, play link and page-visibility pause. Trailers have no voice-over. Trigger a load failure by blocking preview.mp4. The play link remains available.

## Capture recipe

With Vite running on port 4196, run `node arcade/tools/movie.mjs after-midnight` or `node arcade/tools/movie.mjs last-lantern`. ARCADE_BASE overrides the local origin. The script renders original game sequences through Playwright and pipes them to FFmpeg. Audio is the in-game Web Audio score played across the edit with effects bounced per shot. Recheck the English captions after changing cuts. Distribution masters are 1152 × 648, 30 FPS AVC with stereo AAC, with a 14.47 s driving cut and a 13.93 s lantern cut. Rebuild the asset register after changing exports.
